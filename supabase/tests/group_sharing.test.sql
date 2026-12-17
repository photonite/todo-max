begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- a1 owner Alice, a2 Sam, a3 Mia, a4 Jo (outsider / invitee), a5 Pat (Gmail user), a6 Lee
create function pg_temp.act_as(p text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-0000000000' || p, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end; $$;
create function pg_temp.act_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
end; $$;
create function pg_temp.act_system() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'none', true);
end; $$;
create function pg_temp.h(t text) returns text language sql as
  $$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
create function pg_temp.uid(p text) returns uuid language sql as
  $$ select ('00000000-0000-0000-0000-0000000000' || p)::uuid $$;
create function pg_temp.t() returns uuid language sql as
  $$ select '60000000-0000-0000-0000-000000000001'::uuid $$;
create function pg_temp.status() returns text language sql security definer as
  $$ select status from public.todos where id = '60000000-0000-0000-0000-000000000001' $$;
create function pg_temp.members() returns text language sql security definer as
  $$ select coalesce(string_agg(right(user_id::text, 2), ',' order by user_id), 'none')
     from public.todo_members where todo_id = '60000000-0000-0000-0000-000000000001' and ended_at is null $$;
create function pg_temp.state(tok text) returns text language sql as
  $$ select public.get_share_preview(tok) ->> 'state' $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (pg_temp.uid('a1'), 'alice@group.test', now(), '{"full_name":"Alice"}'),
  (pg_temp.uid('a2'), 'sam@group.test',   now(), '{"full_name":"Sam"}'),
  (pg_temp.uid('a3'), 'mia@group.test',   now(), '{"full_name":"Mia"}'),
  (pg_temp.uid('a4'), 'jo@group.test',    now(), '{"full_name":"Jo"}'),
  (pg_temp.uid('a5'), 'patlee@gmail.com', now(), '{"full_name":"Pat"}'),
  (pg_temp.uid('a6'), 'lee.k@work.test',  now(), '{"full_name":"Lee"}');
insert into public.todos (id, owner_id, title, description) values (pg_temp.t(), pg_temp.uid('a1'), 'plan the trip', 'beach');

-- Link: create, preview, several joins
select pg_temp.act_as('a2');
select throws_ok($$ select public.replace_todo_link(pg_temp.t(), pg_temp.h('evil')) $$, '42501', null, 'a non-owner cannot create a link');
select pg_temp.act_as('a1');
select public.replace_todo_link(pg_temp.t(), pg_temp.h('link1'));
select is(pg_temp.state('link1'), 'owner', 'owner sees their own link as owner');
select is(public.accept_share('link1'), false, 'owner cannot join their own todo');
select pg_temp.act_anon();
select is(public.get_share_preview('link1'), '{"state":"available","title":"plan the trip","sender":"Alice"}'::jsonb, 'signed out: title and owner name only');
select pg_temp.act_as('a2');
select is(public.get_share_preview('link1') ->> 'description', 'beach', 'signed in: description shown before joining');
select is_empty('select 1 from public.todos', 'a non-member reads no todo');
select is(public.accept_share('link1'), true, 'Sam joins');
select is(pg_temp.status(), 'accepted', 'first member moves open to accepted');
select is(pg_temp.state('link1'), 'accepted_by_you', 'Sam sees they are already on it');
select is(public.accept_share('link1'), true, 'joining twice is a no-op');
select public.set_todo_status(pg_temp.t(), 'in_progress');
select pg_temp.act_as('a3');
select is(pg_temp.state('link1'), 'available', 'the link still works after someone used it');
select is(public.accept_share('link1'), true, 'Mia joins through the same link');
select is(pg_temp.status(), 'in_progress', 'a later member does not change the status');
select is(pg_temp.members(), 'a2,a3', 'both are members');

-- What members can read and do
select is((select count(*)::int from public.todos), 1, 'a member reads the todo');
select is((select count(*)::int from public.todo_members), 2, 'a member reads co-members');
select is((select string_agg(display_name, ',' order by display_name) from public.profiles), 'Alice,Mia,Sam', 'a member reads the names of owner and co-members, nobody else');
select is_empty('select id from public.todo_links', 'a member cannot read links');
select throws_ok('select token_hash from public.todo_links', '42501', null, 'nobody can read link token hashes');
select throws_ok($$ insert into public.todo_members (todo_id, user_id) values (pg_temp.t(), pg_temp.uid('a4')) $$, '42501', null, 'a member cannot add people directly');
select throws_ok($$ update public.todo_members set ended_at = now(), end_reason = 'removed' $$, '42501', null, 'a member cannot end memberships directly');
select throws_ok($$ select public.remove_member(pg_temp.t(), pg_temp.uid('a2')) $$, '42501', null, 'a member cannot remove someone else');
select throws_ok($$ select public.invite_to_todo(pg_temp.t(), 'x@group.test', pg_temp.h('x')) $$, '42501', null, 'a member cannot invite');
select throws_ok($$ select public.turn_off_todo_link(pg_temp.t()) $$, '42501', null, 'a member cannot turn the link off');
select lives_ok($$ update public.todos set title = 'trip!', due_date = '2030-01-01' $$, 'a member edits the title and due date');
select is((select title from public.todos), 'trip!', 'and the change is saved');
update public.todos set title = 'plan the trip', due_date = null;
select throws_ok($$ update public.todos set color = case when color = 'blue' then 'pink' else 'blue' end $$, '42501', null, 'a member cannot recolor');
delete from public.todos;
select is((select title from public.todos), 'plan the trip', 'a member cannot delete');
select is(public.set_todo_description(pg_temp.t(), 'mountains', 0), true, 'a member edits the description');
select is(public.set_todo_description(pg_temp.t(), 'stale', 0), false, 'a stale edit is refused');
select is((select actor_name from public.todo_activity where kind = 'description'), 'Mia', 'history records the member by name');

-- Group progress
select public.set_todo_status(pg_temp.t(), 'done');
select is(pg_temp.status(), 'done', 'a member who did not start it can finish it');
select pg_temp.act_as('a2');
select public.set_todo_status(pg_temp.t(), 'accepted');
select is(pg_temp.status(), 'accepted', 'a member reopens to accepted');
select pg_temp.act_as('a1');
select throws_ok($$ select public.set_todo_status(pg_temp.t(), 'in_progress') $$, '23514', null, 'the owner cannot start');
select public.set_todo_status(pg_temp.t(), 'done');
select is(pg_temp.status(), 'done', 'the owner can finish');
select public.set_todo_status(pg_temp.t(), 'accepted');
select pg_temp.act_as('a3');
select public.set_todo_status(pg_temp.t(), 'in_progress');
select is(pg_temp.status(), 'in_progress', 'any member can start');
select throws_ok($$ select public.set_todo_status(pg_temp.t(), 'open') $$, '23514', null, 'no jump to open while there are members');
select pg_temp.act_as('a4');
select throws_ok($$ select public.set_todo_status(pg_temp.t(), 'done') $$, '42501', null, 'an outsider cannot change the status');
select throws_ok($$ select public.set_todo_description(pg_temp.t(), 'x', 1) $$, '42501', null, 'an outsider cannot edit the description');
select is_empty('select 1 from public.todo_activity', 'an outsider reads no activity');
select is_empty('select 1 from public.todo_members', 'an outsider reads no members');
select is((select string_agg(display_name, ',') from public.profiles), 'Jo', 'an outsider reads only their own profile');

-- Invites
select pg_temp.act_as('a1');
select is(public.invite_to_todo(pg_temp.t(), 'jo@group.test', pg_temp.h('jo1')) ->> 'status', 'created', 'owner invites Jo');
select is(public.invite_to_todo(pg_temp.t(), 'JO@group.test', pg_temp.h('jo2')) ->> 'status', 'exists', 'a pending invite is not duplicated');
select is(public.invite_to_todo(pg_temp.t(), 'sam@group.test', pg_temp.h('s2')) ->> 'status', 'member', 'a current member is not invited');
select is(public.invite_to_todo(pg_temp.t(), 'alice@group.test', pg_temp.h('s3')) ->> 'status', 'member', 'the owner is not invited');
select is(public.invite_to_todo(pg_temp.t(), 'pat.lee@googlemail.com', pg_temp.h('pat')) ->> 'status', 'created', 'a second address is invited alongside');
select is(public.invite_to_todo(pg_temp.t(), 'leek@work.test', pg_temp.h('lee')) ->> 'status', 'created', 'a third');
select is((select count(*)::int from public.todo_invites), 3, 'owner reads the invites');
select throws_ok('select token_hash from public.todo_invites', '42501', null, 'not even the owner reads invite token hashes');
select pg_temp.act_as('a2');
select is_empty('select id from public.todo_invites', 'a member cannot read invited addresses');
select pg_temp.act_anon();
select is(public.get_share_preview('jo1'), '{"state":"invite_signed_out"}'::jsonb, 'signed out: an invite reveals nothing');
select pg_temp.act_as('a6');
select is(pg_temp.state('jo1'), 'invite_wrong_account', 'another account cannot use it');
select is(public.accept_share('jo1'), false, 'and cannot accept it');
select is(public.reject_share('jo1'), false, 'or reject it');
select is(pg_temp.state('lee'), 'invite_wrong_account', 'dots matter outside Gmail');
select pg_temp.act_as('a5');
select is(pg_temp.state('pat'), 'available', 'Gmail: dots and googlemail are ignored');
select is(public.accept_share('pat'), true, 'Pat accepts');
select pg_temp.act_as('a6');
select is(pg_temp.state('pat'), 'unavailable', 'a used invite tells others nothing');
select pg_temp.act_as('a4');
select is_empty('select id from public.todo_invites', 'a pending invitee cannot read invites');
select is(pg_temp.state('jo1'), 'available', 'Jo sees the invite');
select is(public.reject_share('jo1'), true, 'Jo rejects');
select is(pg_temp.state('jo1'), 'declined', 'it shows as declined');
select is(public.accept_share('jo1'), false, 'and cannot be accepted afterwards');
select pg_temp.act_as('a1');
select is(public.invite_to_todo(pg_temp.t(), 'jo@group.test', pg_temp.h('jo3')) ->> 'status', 'created', 'a declined person can be invited again');
select public.withdraw_invite((select id from public.todo_invites where invited_email = 'jo@group.test' and declined_at is null));
select pg_temp.act_as('a4');
select is(pg_temp.state('jo3'), 'unavailable', 'a withdrawn invite is dead');
select is(public.accept_share('jo3'), false, 'and cannot be accepted');

-- Link replaced, link rejected, link off
select pg_temp.act_as('a1');
select public.replace_todo_link(pg_temp.t(), pg_temp.h('link2'));
select pg_temp.act_as('a4');
select is(pg_temp.state('link1'), 'unavailable', 'the replaced link is dead');
select is(public.reject_share('link2'), true, 'Jo rejects the link');
select is(pg_temp.state('link2'), 'declined', 'declined for Jo');
select is(public.accept_share('link2'), false, 'Jo cannot accept a link they rejected');
select pg_temp.act_as('a6');
select is(pg_temp.state('link2'), 'available', 'someone else still can');
select pg_temp.act_as('a1');
select public.turn_off_todo_link(pg_temp.t());
select pg_temp.act_as('a6');
select is(public.accept_share('link2'), false, 'a turned-off link admits nobody');
select is(pg_temp.members(), 'a2,a3,a5', 'people who joined are unaffected by the link going away');

-- Remove, blocked, invited back
select pg_temp.act_as('a1');
select public.replace_todo_link(pg_temp.t(), pg_temp.h('link3'));
select public.remove_member(pg_temp.t(), pg_temp.uid('a2'));
select is(pg_temp.members(), 'a3,a5', 'removing Sam leaves the others');
select is(pg_temp.status(), 'in_progress', 'and leaves the status alone');
select pg_temp.act_as('a2');
select is_empty('select 1 from public.todos', 'Sam can no longer read the todo');
select is_empty('select 1 from public.todo_activity', 'or its activity');
select results_eq('select end_reason from public.todo_members', $$ values ('removed') $$, 'Sam still reads their own ended row, and only that');
select is((select string_agg(display_name, ',') from public.profiles), 'Sam', 'Sam no longer reads the others'' names');
select throws_ok($$ select public.set_todo_status(pg_temp.t(), 'done') $$, '42501', null, 'Sam can no longer change the status');
select is(pg_temp.state('link3'), 'unavailable', 'a removed person finds the link unavailable');
select is(public.accept_share('link3'), false, 'and cannot join through it');
select pg_temp.act_as('a1');
select is(public.invite_to_todo(pg_temp.t(), 'sam@group.test', pg_temp.h('samback')) ->> 'status', 'created', 'owner invites Sam back');
select pg_temp.act_as('a2');
select is(public.accept_share('samback'), true, 'Sam accepts the new invite');
select is(pg_temp.members(), 'a2,a3,a5', 'Sam is a member again');

-- Leave, rejoin, last one out
select public.leave_todo(pg_temp.t());
select is(pg_temp.members(), 'a3,a5', 'Sam leaves');
select is_empty('select 1 from public.todos', 'and can no longer read it');
select is(public.accept_share('link3'), true, 'someone who left can rejoin through the link');
select pg_temp.act_as('a1');
select throws_ok($$ select public.leave_todo(pg_temp.t()) $$, '42501', null, 'the owner cannot leave');
select public.remove_member(pg_temp.t(), pg_temp.uid('a3'));
select public.remove_member(pg_temp.t(), pg_temp.uid('a5'));
select is(pg_temp.status(), 'in_progress', 'still in progress with one member left');
select pg_temp.act_as('a2');
select public.leave_todo(pg_temp.t());
select is(pg_temp.members(), 'none', 'the last member leaves');
select is(pg_temp.status(), 'open', 'and the todo goes back to open');
select is(public.accept_share('link3'), true, 'Sam joins once more');
select public.set_todo_status(pg_temp.t(), 'done');
select public.leave_todo(pg_temp.t());
select is(pg_temp.status(), 'done', 'a done todo stays done when the last member leaves');
select is(public.accept_share('link3'), true, 'joining a done todo');
select is(pg_temp.status(), 'done', 'leaves it done');
select pg_temp.act_as('a1');
select public.set_todo_status(pg_temp.t(), 'accepted');
select public.remove_member(pg_temp.t(), pg_temp.uid('a2'));
select is(pg_temp.status(), 'open', 'removing the last member resets to open');
select is((select count(*)::int from public.todo_activity where kind = 'description' and actor_name = 'Mia'), 1, 'a removed member''s edits stay in the activity, with their name');

-- No longer connected
select pg_temp.act_as('a3');
select is((select string_agg(display_name, ',') from public.profiles), 'Mia', 'people who share nothing any more cannot read each other');
select pg_temp.act_anon();
select throws_ok('select 1 from public.todo_members', '42501', null, 'anon cannot read members');
select throws_ok($$ select public.leave_todo(pg_temp.t()) $$, '42501', null, 'anon cannot call member functions');

select * from finish();
rollback;
