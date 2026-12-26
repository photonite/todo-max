begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- e1 Lena owns the top, e2 Sam is a member of it, e3 Luca is invited in the middle,
-- e4 Nora is invited at a leaf, e5 Jo is an outsider.
--
--   trip            Lena, Sam
--   +-- flights     (Sam's)
--   +-- hotel       Lena, Sam + Luca
--       +-- parking Lena, Sam, Luca + Nora
create function pg_temp.act_as(p text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-0000000000' || p, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end; $$;
create function pg_temp.act_system() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'none', true);
end; $$;
create function pg_temp.uid(p text) returns uuid language sql as
  $$ select ('00000000-0000-0000-0000-0000000000' || p)::uuid $$;
create function pg_temp.h(p text) returns text language sql as
  $$ select encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;
-- Lookups by title are kept to this test's users (ids starting 00000000-0000-0000-0000-): other data may share a title.
create function pg_temp.id(p text) returns uuid language sql security definer as
  $$ select id from public.todos where title = p and owner_id::text like '00000000-0000-0000-0000-%' $$;
create function pg_temp.status(p text) returns text language sql security definer as
  $$ select status from public.todos where title = p and owner_id::text like '00000000-0000-0000-0000-%' $$;
create function pg_temp.owner(p text) returns text language sql security definer as
  $$ select pr.display_name from public.todos t join public.profiles pr on pr.id = t.owner_id where t.title = p and t.owner_id::text like '00000000-0000-0000-0000-%' $$;
-- What the current user can read, by title.
create function pg_temp.sees() returns text language sql as
  $$ select coalesce(string_agg(title, ',' order by title), '-') from public.todos $$;
create function pg_temp.people(p text) returns text language sql as $$
  select coalesce((select string_agg(pr.display_name, ',' order by pr.display_name)
    from public.todo_overview() o cross join unnest(o.people) u join public.profiles pr on pr.id = u
    where o.todo_id = pg_temp.id(p)), '-') $$;
create function pg_temp.parent(p text) returns text language sql as $$
  select coalesce((select t.title from public.todo_overview() o join public.todos t on t.id = o.parent_id
    where o.todo_id = pg_temp.id(p)), 'none') $$;
-- Who has been notified of `kind` about a todo, with * for those who will be emailed.
create function pg_temp.told(p_kind text, p_title text) returns text language sql security definer as $$
  select coalesce(string_agg(pr.display_name || case when n.email_due_at is null then '' else '*' end, ',' order by pr.display_name), 'nobody')
  from public.notifications n join public.profiles pr on pr.id = n.user_id
  where n.kind = p_kind and n.todo_title = p_title and n.user_id::text like '00000000-0000-0000-0000-%';
$$;
create function pg_temp.forget() returns void language sql security definer as
  $$ delete from public.notifications $$;
-- Makes everything due and claims it, as "kind:name".
create function pg_temp.claim() returns text language plpgsql security definer as $$
declare r text;
begin
  update public.notifications set email_due_at = now() - interval '1 second'
    where email_due_at is not null and email_sent_at is null and email_dropped_at is null;
  select coalesce(string_agg(kind || ':' || split_part(email, '@', 1), ',' order by kind, email), 'nothing') into r
    from public.claim_due_emails();
  return r;
end; $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (pg_temp.uid('e1'), 'lena@sub.test', now(), '{"full_name":"Lena"}'),
  (pg_temp.uid('e2'), 'sam@sub.test',  now(), '{"full_name":"Sam"}'),
  (pg_temp.uid('e3'), 'luca@sub.test', now(), '{"full_name":"Luca"}'),
  (pg_temp.uid('e4'), 'nora@sub.test', now(), '{"full_name":"Nora"}'),
  (pg_temp.uid('e5'), 'jo@sub.test',   now(), '{"full_name":"Jo"}');

select pg_temp.act_as('e1');
insert into public.todos (owner_id, title, color) values (pg_temp.uid('e1'), 'trip', 'pink');
select public.replace_todo_link(pg_temp.id('trip'), pg_temp.h('trip'));
select pg_temp.act_as('e2'); select public.accept_share('trip');

-- Creating
select lives_ok($$ select public.add_subtask(pg_temp.id('trip'), 'flights') $$, 'a member adds a subtask');
select is(pg_temp.owner('flights'), 'Sam', 'and owns it');
select pg_temp.act_as('e1');
select lives_ok($$ select public.add_subtask(pg_temp.id('trip'), 'hotel') $$, 'the owner adds one');
select lives_ok($$ select public.add_subtask(pg_temp.id('hotel'), 'parking') $$, 'a subtask can have a subtask');
select is((select color from public.todos where title = 'parking'), 'pink', 'it takes its color from above');
select throws_ok($$ select public.add_subtask(pg_temp.id('trip'), '   ') $$, '23514', null, 'an empty title is refused');
select throws_ok($$ insert into public.todos (owner_id, title, parent_id) values (pg_temp.uid('e1'), 'sneaky', pg_temp.id('trip')) $$, '42501', null, 'parent_id cannot be set directly');
select throws_ok($$ select parent_id from public.todos $$, '42501', null, 'parent_id cannot be read');
select throws_ok($$ update public.todos set parent_id = null where title = 'hotel' $$, '42501', null, 'parent_id cannot be changed');

-- Invites into the middle and a leaf
select public.replace_todo_link(pg_temp.id('hotel'), pg_temp.h('hotel'));
select public.replace_todo_link(pg_temp.id('parking'), pg_temp.h('parking'));
select pg_temp.act_as('e3');
select is(public.get_share_preview('hotel') ->> 'title', 'hotel', 'the preview shows the subtask');
select ok(public.get_share_preview('hotel')::text not like '%trip%', 'and nothing about what is above');
select ok(public.accept_share('hotel'), 'Luca joins in the middle');
select pg_temp.act_as('e4');
select ok(public.accept_share('parking'), 'Nora joins at a leaf');
select is(pg_temp.status('hotel'), 'open', 'joining a subtask does not make it accepted');

-- Who sees what
select pg_temp.act_as('e1'); select is(pg_temp.sees(), 'flights,hotel,parking,trip', 'the top owner sees the tree, including a member''s subtask');
select pg_temp.act_as('e2'); select is(pg_temp.sees(), 'flights,hotel,parking,trip', 'a top member sees the tree');
select pg_temp.act_as('e3'); select is(pg_temp.sees(), 'hotel,parking', 'invited in the middle: that and what is under it');
select pg_temp.act_as('e4'); select is(pg_temp.sees(), 'parking', 'invited at a leaf: only that');
select pg_temp.act_as('e5'); select is(pg_temp.sees(), '-', 'an outsider sees nothing');

select pg_temp.act_as('e1');
select is(pg_temp.parent('parking'), 'hotel', 'the overview gives the parent to someone who can see it');
select is(pg_temp.parent('trip'), 'none', 'a top-level todo has none');
select pg_temp.act_as('e3');
select is(pg_temp.parent('hotel'), 'none', 'invited in the middle: the parent is indistinguishable from none');
select is(pg_temp.parent('parking'), 'hotel', 'but the link below is there');
select is((select count(*)::int from public.todo_overview()), 2, 'and the overview has no other rows');
select is(pg_temp.people('hotel'), 'Lena,Luca,Sam', 'the people on a subtask include those from above');
select pg_temp.act_as('e4');
select is(pg_temp.people('parking'), 'Lena,Luca,Nora,Sam', 'from every level above');
select is(pg_temp.parent('parking'), 'none', 'invited at a leaf: no parent');
select pg_temp.act_as('e5');
select is((select count(*)::int from public.todo_overview()), 0, 'an outsider gets an empty overview');

-- Activity, comments, members and profiles follow
select pg_temp.act_as('e3');
select is((select count(*)::int from public.todo_activity where todo_id = pg_temp.id('trip')), 0, 'Luca reads none of the trip''s activity');
select ok((select count(*) from public.todo_activity where todo_id = pg_temp.id('parking')) > 0, 'but reads activity under his subtask');
select is((select count(*)::int from public.todo_members where todo_id = pg_temp.id('trip')), 0, 'Luca reads none of the trip''s members');
select throws_ok($$ select public.add_comment(pg_temp.id('trip'), 'hi') $$, '42501', null, 'Luca cannot comment on the trip');
select throws_ok($$ select public.add_subtask(pg_temp.id('trip'), 'intruder') $$, '42501', null, 'or add to it');
select lives_ok($$ select public.add_comment(pg_temp.id('parking'), 'is there a garage') $$, 'he can comment under his subtask');
select ok(exists (select 1 from public.profiles where display_name = 'Sam'), 'he can see the faces of people from above');
select ok(not exists (select 1 from public.profiles where display_name = 'Jo'), 'but not of an outsider');
select pg_temp.act_as('e4');
select is((select count(*)::int from public.todo_entries), 1, 'Nora reads the comment on her leaf');
select pg_temp.act_as('e2');
select is((select count(*)::int from public.todo_entries where todo_id = pg_temp.id('parking')), 1, 'so does a top member');
select pg_temp.act_as('e5');
select is((select count(*)::int from public.todo_entries), 0, 'an outsider reads no comments');
select ok(not exists (select 1 from public.profiles where display_name = 'Nora'), 'and no profiles');

select pg_temp.act_system();
select is(pg_temp.told('commented', 'parking'), 'Lena*,Nora*,Sam*', 'a comment reaches everyone on the subtask, from any level');

-- Depth
select pg_temp.act_as('e1');
insert into public.todos (owner_id, title) values (pg_temp.uid('e1'), 'level 1');
select lives_ok($$ do $do$ begin
  for i in 2..10 loop perform public.add_subtask(pg_temp.id('level ' || (i - 1)), 'level ' || i); end loop;
end $do$ $$, 'ten levels are allowed');
select throws_ok($$ select public.add_subtask(pg_temp.id('level 10'), 'level 11') $$, '23514', null, 'an eleventh is not');
delete from public.todos where title = 'level 1';
select is((select count(*)::int from public.todos where title like 'level %'), 0, 'deleting the top deletes all ten');

-- Color and paper
select pg_temp.act_as('e1');
update public.todos set color = 'blue', paper = 'checks' where title = 'trip';
select is((select string_agg(distinct color || ' ' || paper, ',') from public.todos), 'blue checks', 'recoloring the top recolors the tree');
select throws_ok($$ update public.todos set color = 'green' where title = 'hotel' $$, '42501', null, 'a subtask has no color of its own');

-- Managing
select pg_temp.act_as('e1');
update public.todos set title = 'fly' where title = 'flights';
select is(pg_temp.owner('fly'), 'Sam', 'the top owner renames a member''s subtask');
update public.todos set title = 'flights' where title = 'fly';
select throws_ok($$ update public.todos set owner_id = pg_temp.uid('e1') where title = 'flights' $$, '42501', null, 'but cannot take it over');
select pg_temp.act_as('e2');
update public.todos set title = 'hostel' where title = 'hotel';
select is(pg_temp.owner('hostel'), 'Lena', 'a member renames someone else''s subtask');
update public.todos set title = 'hotel' where title = 'hostel';
delete from public.todos where title = 'hotel';
select ok(pg_temp.id('hotel') is not null, 'or delete it');
select throws_ok($$ select public.replace_todo_link(pg_temp.id('hotel'), pg_temp.h('x')) $$, '42501', null, 'or make a link to it');
select throws_ok($$ select public.invite_to_todo(pg_temp.id('hotel'), 'x@sub.test', pg_temp.h('x1')) $$, '42501', null, 'or invite to it');
select pg_temp.act_as('e3');
update public.todos set due_date = '2030-01-01' where title = 'hotel';
select is((select due_date from public.todos where title = 'hotel'), '2030-01-01'::date, 'a guest sets the due date of the subtask they are on');
update public.todos set due_date = null where title = 'hotel';
select pg_temp.act_as('e1');
select is(public.invite_to_todo(pg_temp.id('flights'), 'jo@sub.test', pg_temp.h('jo-flights')) ->> 'status', 'created', 'the top owner invites to a member''s subtask');
select ok(exists (select 1 from public.invite_contacts where email = 'jo@sub.test'), 'the address is remembered for the person who typed it');
select ok(exists (select 1 from public.todo_invites where todo_id = pg_temp.id('flights')), 'and the top owner sees the invite');
select is(public.claim_invite_email((select id from public.todo_invites where todo_id = pg_temp.id('flights'))) ->> 'status', 'send', 'and can email it');
select is(public.invite_to_todo(pg_temp.id('parking'), 'sam@sub.test', pg_temp.h('sam-parking')) ->> 'status', 'member', 'someone already on it from above is not invited');
select pg_temp.act_as('e2');
select ok(exists (select 1 from public.todo_invites where todo_id = pg_temp.id('flights')), 'the subtask''s owner sees invites to it');
select lives_ok($$ select public.withdraw_invite((select id from public.todo_invites where todo_id = pg_temp.id('flights'))) $$, 'and can withdraw them');
select pg_temp.act_as('e3');
select is((select count(*)::int from public.todo_invites), 0, 'a guest reads no invites');

-- Parent activity
select pg_temp.act_system();
select is((select string_agg(next, ',' order by id) from public.todo_activity where todo_id = pg_temp.id('trip') and kind = 'subtask_added'), 'flights,hotel', 'the trip records its direct subtasks being added');
select is((select string_agg(next, ',' order by id) from public.todo_activity where todo_id = pg_temp.id('hotel') and kind = 'subtask_added'), 'parking', 'and the hotel records its own');
select is((select count(*)::int from public.todo_activity where kind = 'comment_edited' and todo_id = pg_temp.id('hotel')), 0, 'comments below add nothing above');

-- Adding notifies
select pg_temp.forget();
select pg_temp.act_as('e2');
select public.add_subtask(pg_temp.id('trip'), 'passport');
select is(pg_temp.told('subtask_added', 'passport'), 'Lena', 'adding a subtask tells the others on the parent, without email');

-- Status. The hotel can only be finished once what is in it is.
select pg_temp.act_system();
update public.todos set status = 'done' where title = 'parking' and owner_id::text like '00000000-0000-0000-0000-%';
select pg_temp.act_as('e3');
select lives_ok($$ select public.set_todo_status(pg_temp.id('hotel'), 'in_progress') $$, 'a guest can start a subtask');
select lives_ok($$ select public.set_todo_status(pg_temp.id('hotel'), 'done') $$, 'and finish it');
select ok(public.undo_complete(pg_temp.id('hotel')), 'undo works');
select is(pg_temp.status('hotel'), 'in_progress', 'and restores what it was');
select pg_temp.act_as('e1');
select lives_ok($$ select public.set_todo_status(pg_temp.id('hotel'), 'accepted') $$, 'asking for accepted on a subtask');
select is(pg_temp.status('hotel'), 'open', 'makes it open: a subtask is never accepted');
select pg_temp.act_as('e5');
select throws_ok($$ select public.set_todo_status(pg_temp.id('hotel'), 'done') $$, '42501', null, 'an outsider cannot touch it');

select pg_temp.act_system();
update public.todos set status = 'open' where title = 'parking' and owner_id::text like '00000000-0000-0000-0000-%';

-- Completion emails: whoever added it and whoever owns the todo it is in, never the actor.
select pg_temp.forget();
select pg_temp.act_as('e3');
select public.set_todo_status(pg_temp.id('parking'), 'done');
select is(pg_temp.told('done_by_recipient', 'parking'), 'Lena*,Nora,Sam', 'Lena added it and owns the hotel: one email, for Lena');
select is(pg_temp.claim(), 'done_by_recipient:lena', 'and it is sent');
select pg_temp.forget();
select public.set_todo_status(pg_temp.id('parking'), 'open');
select is(pg_temp.told('reopened_by_recipient', 'parking'), 'Lena,Nora,Sam', 'reopening emails nobody');
select pg_temp.act_as('e1');
select public.set_todo_status(pg_temp.id('flights'), 'done');
select is(pg_temp.told('done_by_recipient', 'flights'), 'Sam*', 'the owner of the trip finishing Sam''s subtask emails Sam');
select public.set_todo_status(pg_temp.id('flights'), 'open');
select is(pg_temp.claim(), 'nothing', 'unticked in time: no email');
select pg_temp.act_system();
select is((select string_agg(kind, ',' order by id) from public.todo_activity where todo_id = pg_temp.id('trip') and next = 'flights' and kind in ('subtask_done', 'subtask_reopened')), 'subtask_done,subtask_reopened', 'the trip records it finishing and reopening');

-- Assigning
select pg_temp.forget();
select pg_temp.act_as('e1');
select is((select count(*)::int from public.todo_assignees), 0, 'nothing starts assigned');
select lives_ok($$ select public.assign_todo(pg_temp.id('hotel'), pg_temp.uid('e3')) $$, 'assign to one person');
select lives_ok($$ select public.assign_todo(pg_temp.id('hotel'), pg_temp.uid('e2')) $$, 'and to a second');
select is((select count(*)::int from public.todo_assignees where todo_id = pg_temp.id('hotel')), 2, 'both are assignees');
select is(pg_temp.told('assigned', 'hotel'), 'Luca*,Sam*', 'both are told and will be emailed');
select lives_ok($$ select public.assign_todo(pg_temp.id('hotel'), pg_temp.uid('e1')) $$, 'taking it yourself');
select is(pg_temp.told('assigned', 'hotel'), 'Luca*,Sam*', 'tells nobody');
select throws_ok($$ select public.assign_todo(pg_temp.id('trip'), pg_temp.uid('e3')) $$, '42501', null, 'Luca is not on the trip, so it cannot be given to him');
select throws_ok($$ insert into public.todo_assignees values (pg_temp.id('trip'), pg_temp.uid('e1')) $$, '42501', null, 'no direct writes');
select lives_ok($$ select public.unassign_todo(pg_temp.id('hotel'), pg_temp.uid('e3')) $$, 'unassigning');
select is(pg_temp.claim(), 'assigned:sam', 'taken back in time: only Sam is emailed');
select pg_temp.act_as('e5');
select throws_ok($$ select public.assign_todo(pg_temp.id('hotel'), pg_temp.uid('e5')) $$, '42501', null, 'an outsider cannot assign');
select is((select count(*)::int from public.todo_assignees), 0, 'or read assignees');
select pg_temp.act_system();
select is((select string_agg(kind || ':' || subject_name, ',' order by id) from public.todo_activity where todo_id = pg_temp.id('hotel') and kind like '%assigned'), 'assigned:Luca,assigned:Sam,assigned:Lena,unassigned:Luca', 'assignment is recorded');

-- An assigned owner can start their own shared todo
select pg_temp.act_as('e1');
select throws_ok($$ select public.set_todo_status(pg_temp.id('trip'), 'in_progress') $$, '23514', null, 'an owner who is not assigned cannot start a shared todo');
select public.assign_todo(pg_temp.id('trip'), pg_temp.uid('e1'));
select lives_ok($$ select public.set_todo_status(pg_temp.id('trip'), 'in_progress') $$, 'once assigned to them, they can');

-- Leaving and removal
select pg_temp.act_as('e2');
select public.add_subtask(pg_temp.id('parking'), 'ticket');
select public.assign_todo(pg_temp.id('parking'), pg_temp.uid('e2'));
select throws_ok($$ select public.leave_todo(pg_temp.id('hotel')) $$, '42501', null, 'being on a subtask from above is not something to leave');
-- Sam also joins flights' sibling by invite, which must survive removal from the trip.
select pg_temp.act_system();
insert into public.todos (owner_id, parent_id, title) values (pg_temp.uid('e1'), pg_temp.id('trip'), 'dinner');
insert into public.todo_members (todo_id, user_id) values (pg_temp.id('dinner'), pg_temp.uid('e2'));
insert into public.todo_assignees values (pg_temp.id('dinner'), pg_temp.uid('e2'));
select pg_temp.act_as('e1');
select lives_ok($$ select public.remove_member(pg_temp.id('trip'), pg_temp.uid('e2')) $$, 'Sam is removed from the trip');
select is(pg_temp.owner('flights'), 'Lena', 'what Sam added passes to the trip''s owner');
select is(pg_temp.owner('ticket'), 'Lena', 'at any depth');
select pg_temp.act_as('e2');
select is(pg_temp.sees(), 'dinner', 'Sam keeps only what they were invited to directly');
select is(pg_temp.parent('dinner'), 'none', 'and it no longer has a parent as far as Sam can tell');
select is(public.get_share_preview('hotel') ->> 'state', 'unavailable', 'a link further down is dead to someone removed above');
select ok(not public.accept_share('hotel'), 'and cannot be accepted');
select ok(not public.accept_share('parking'), 'at any depth');
select pg_temp.act_system();
select is((select string_agg(t.title, ',' order by t.title) from public.todo_assignees a join public.todos t on t.id = a.todo_id where a.user_id = pg_temp.uid('e2')), 'dinner', 'Sam is no longer assigned anything they cannot see');
select is((select string_agg(display_name, ',') from public.todo_assignees a join public.profiles p on p.id = a.user_id where a.todo_id = pg_temp.id('hotel')), 'Lena', 'other assignees are unchanged');

-- Emails stop with access
select pg_temp.forget();
insert into public.notifications (user_id, kind, todo_id, actor_name, todo_title, email_due_at)
values (pg_temp.uid('e2'), 'done_by_recipient', pg_temp.id('parking'), 'Luca', 'parking', now());
update public.todos set status = 'done' where title = 'ticket' and owner_id::text like '00000000-0000-0000-0000-%';
update public.todos set status = 'done' where title = 'parking' and owner_id::text like '00000000-0000-0000-0000-%';
select is(pg_temp.claim(), 'nothing', 'an email about a subtask is dropped after removal from higher up');

-- Leaving hands over too
select pg_temp.act_as('e3');
select public.add_subtask(pg_temp.id('hotel'), 'breakfast');
select lives_ok($$ select public.leave_todo(pg_temp.id('hotel')) $$, 'Luca leaves the hotel');
select is(pg_temp.owner('breakfast'), 'Lena', 'and what he added passes to the hotel''s owner');
select is(pg_temp.sees(), '-', 'he sees nothing now');

-- A client that doesn't know it is looking at a subtask
select public.set_todo_status(pg_temp.id('breakfast'), 'done') from (select pg_temp.act_as('e1')) _;
select lives_ok($$ select public.set_todo_status(pg_temp.id('breakfast'), 'accepted') $$, 'reopening a subtask as accepted is accepted');
select is(pg_temp.status('breakfast'), 'open', 'and leaves it open');

-- Deleting
select pg_temp.forget();
select pg_temp.act_as('e1');
delete from public.todos where title = 'breakfast';
select is((select next from public.todo_activity where todo_id = pg_temp.id('hotel') and kind = 'subtask_deleted'), 'breakfast', 'deleting a subtask is recorded on its parent');
select lives_ok($$ delete from public.todos where title = 'trip' $$, 'deleting the top succeeds');
select pg_temp.act_system();
select is((select count(*)::int from public.todos where title in ('trip','flights','hotel','parking','ticket','passport','dinner') and owner_id::text like '00000000-0000-0000-0000-%'), 0, 'and takes the whole tree');
select is(pg_temp.told('deleted', 'parking'), 'Nora', 'someone invited to a subtask is told that it went');
select is(pg_temp.told('deleted', 'dinner'), 'Sam', 'each by the title they know');

-- A todo waits for its subtasks
select pg_temp.act_as('e1');
insert into public.todos (owner_id, title) values (pg_temp.uid('e1'), 'move house');
select public.add_subtask(pg_temp.id('move house'), 'pack boxes');
select public.add_subtask(pg_temp.id('pack boxes'), 'buy tape');
select throws_ok($$ select public.set_todo_status(pg_temp.id('move house'), 'done') $$, '23514', null, 'a todo cannot be finished before its subtask');
select throws_ok($$ select public.set_todo_status(pg_temp.id('pack boxes'), 'done') $$, '23514', null, 'nor a subtask before its own');
select throws_ok($$ update public.todos set status = 'done' where title = 'move house' $$, '23514', null, 'nor by writing to the table directly');
select public.set_todo_status(pg_temp.id('buy tape'), 'done');
select throws_ok($$ select public.set_todo_status(pg_temp.id('move house'), 'done') $$, '23514', null, 'a finished grandchild is not enough');
select public.set_todo_status(pg_temp.id('pack boxes'), 'done');
select lives_ok($$ select public.set_todo_status(pg_temp.id('move house'), 'done') $$, 'once they are all done, it can be');
select public.set_todo_status(pg_temp.id('buy tape'), 'open');
select is(pg_temp.status('pack boxes'), 'open', 'reopening a subtask reopens the one above it');
select is(pg_temp.status('move house'), 'open', 'and so on to the top');
select public.set_todo_status(pg_temp.id('buy tape'), 'done');
select is(pg_temp.status('pack boxes'), 'open', 'finishing it again does not finish them');
select public.set_todo_status(pg_temp.id('pack boxes'), 'done');
select public.set_todo_status(pg_temp.id('move house'), 'done');
select public.add_subtask(pg_temp.id('move house'), 'change address');
select is(pg_temp.status('move house'), 'open', 'adding a subtask to a finished todo reopens it');
select public.set_todo_status(pg_temp.id('change address'), 'done');
select public.set_todo_status(pg_temp.id('move house'), 'done');
select public.set_todo_status(pg_temp.id('pack boxes'), 'in_progress');
select is(pg_temp.status('move house'), 'open', 'so does starting a finished subtask again');
select public.set_todo_status(pg_temp.id('pack boxes'), 'done');
select public.set_todo_status(pg_temp.id('move house'), 'done');
select public.set_todo_status(pg_temp.id('buy tape'), 'open');
select public.set_todo_status(pg_temp.id('buy tape'), 'done');
select public.set_todo_status(pg_temp.id('pack boxes'), 'done');
select ok(public.undo_complete(pg_temp.id('pack boxes')), 'undoing a subtask''s completion still works');
select isnt(pg_temp.status('move house'), 'done', 'and what is above it is not left finished');

select pg_temp.act_system();
insert into public.todo_members (todo_id, user_id) values (pg_temp.id('move house'), pg_temp.uid('e2'));
update public.todos set status = 'accepted' where title = 'move house' and owner_id::text like '00000000-0000-0000-0000-%';
select pg_temp.act_as('e1');
select public.set_todo_status(pg_temp.id('pack boxes'), 'done');
select public.set_todo_status(pg_temp.id('move house'), 'done');
select public.set_todo_status(pg_temp.id('pack boxes'), 'open');
select is(pg_temp.status('move house'), 'accepted', 'a shared top-level todo reopens as accepted');

select * from finish();
rollback;
