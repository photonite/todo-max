begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- c1 owner Alice, c2 Sam, c3 Mia, c4 Jo (outsider)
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
create function pg_temp.t() returns uuid language sql as
  $$ select '71000000-0000-0000-0000-000000000001'::uuid $$;
create function pg_temp.h(p text) returns text language sql as
  $$ select encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;
-- Entries added since the last call to mark(), oldest first, as "kind:actor".
create temp table mark (id bigint);
insert into mark values (0);
create function pg_temp.fresh() returns text language plpgsql security definer as $$
declare r text;
begin
  select coalesce(string_agg(kind || ':' || coalesce(actor_name, '-'), ',' order by id), 'none') into r
  from public.todo_activity where todo_id = pg_temp.t() and id > (select id from mark);
  update mark set id = coalesce((select max(id) from public.todo_activity), 0);
  return r;
end; $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (pg_temp.uid('c1'), 'alice@activity.test', now(), '{"full_name":"Alice"}'),
  (pg_temp.uid('c2'), 'sam@activity.test',   now(), '{"full_name":"Sam"}'),
  (pg_temp.uid('c3'), 'mia@activity.test',   now(), '{"full_name":"Mia"}'),
  (pg_temp.uid('c4'), 'jo@activity.test',    now(), '{"full_name":"Jo"}');

-- Changes to the todo
select pg_temp.act_as('c1');
insert into public.todos (id, owner_id, title) values (pg_temp.t(), pg_temp.uid('c1'), 'trip');
select is(pg_temp.fresh(), 'created:Alice', 'creating is logged');
update public.todos set title = 'plan the trip' where id = pg_temp.t();
select is((select previous || ' > ' || next from public.todo_activity where kind = 'renamed'), 'trip > plan the trip', 'a rename keeps both titles');
select is(pg_temp.fresh(), 'renamed:Alice', 'a rename is one entry');
update public.todos set due_date = '2030-01-01' where id = pg_temp.t();
update public.todos set due_date = '2030-02-01' where id = pg_temp.t();
update public.todos set due_date = null where id = pg_temp.t();
select results_eq(
  $$ select coalesce(previous, '-') || ' > ' || coalesce(next, '-') from public.todo_activity where kind = 'due_date' order by id $$,
  $$ values ('- > 2030-01-01'), ('2030-01-01 > 2030-02-01'), ('2030-02-01 > -') $$,
  'setting, changing and clearing the due date keep the dates');
select pg_temp.fresh();
update public.todos set title = 'the trip', due_date = '2030-03-01' where id = pg_temp.t();
select is(pg_temp.fresh(), 'renamed:Alice,due_date:Alice', 'two fields in one save are two entries');
update public.todos set title = 'the trip' where id = pg_temp.t();
select is(pg_temp.fresh(), 'none', 'a save that changes nothing logs nothing');
update public.todos set color = 'pink', paper = 'checks' where id = pg_temp.t();
select is(pg_temp.fresh(), 'none', 'color and paper are not logged');
insert into public.todo_pins (user_id, todo_id) values (pg_temp.uid('c1'), pg_temp.t());
select is(pg_temp.fresh(), 'none', 'pinning is not logged');

-- Solo progress
select public.set_todo_status(pg_temp.t(), 'done');
select is(pg_temp.fresh(), 'done:Alice', 'done is logged');
select public.set_todo_status(pg_temp.t(), 'open');
select is(pg_temp.fresh(), 'reopened:Alice', 'reopening to open is logged');

-- Invites
select public.invite_to_todo(pg_temp.t(), 'sam@activity.test', pg_temp.h('sam'));
select is(pg_temp.fresh(), 'invited:Alice', 'inviting is logged');
select public.invite_to_todo(pg_temp.t(), 'sam@activity.test', pg_temp.h('sam2'));
select is(pg_temp.fresh(), 'none', 'inviting an address that is already pending logs nothing');
select public.invite_to_todo(pg_temp.t(), 'gone@activity.test', pg_temp.h('gone'));
select pg_temp.fresh();
select public.withdraw_invite((select id from public.todo_invites where invited_email = 'gone@activity.test'));
select is(pg_temp.fresh(), 'withdrew:Alice', 'withdrawing is logged');
select public.withdraw_invite((select id from public.todo_invites where invited_email = 'gone@activity.test'));
select is(pg_temp.fresh(), 'none', 'withdrawing twice logs once');
select public.invite_to_todo(pg_temp.t(), 'jo@activity.test', pg_temp.h('jo'));
select pg_temp.fresh();
select pg_temp.act_as('c4');
select is(public.reject_share('jo'), true, 'Jo declines');
select is(pg_temp.fresh(), 'declined:-', 'a decline is logged without a name');
select public.reject_share('jo');
select is(pg_temp.fresh(), 'none', 'declining twice logs once');
select pg_temp.act_as('c1');
select public.withdraw_invite((select id from public.todo_invites where invited_email = 'jo@activity.test'));
select is(pg_temp.fresh(), 'none', 'clearing a declined invite is not a withdrawal');

-- Joining and progress together
select pg_temp.act_as('c2');
select is(public.accept_share('sam'), true, 'Sam accepts');
select is(pg_temp.fresh(), 'accepted:Sam', 'accepting is one entry, with none for open to accepted');
select public.accept_share('sam');
select is(pg_temp.fresh(), 'none', 'accepting twice logs once');
select public.set_todo_status(pg_temp.t(), 'in_progress');
select is(pg_temp.fresh(), 'started:Sam', 'starting is logged');
select public.set_todo_status(pg_temp.t(), 'done');
select is(pg_temp.fresh(), 'done:Sam', 'a member finishing is logged');
select is(public.undo_complete(pg_temp.t()), true, 'Sam undoes it');
select is(pg_temp.fresh(), 'undone:Sam', 'an undo is logged as an undo');
select public.set_todo_status(pg_temp.t(), 'done');
select pg_temp.fresh();
select public.set_todo_status(pg_temp.t(), 'accepted');
select is(pg_temp.fresh(), 'reopened:Sam', 'reopening to accepted is logged');
select public.set_todo_description(pg_temp.t(), 'beach', 0);
select is(pg_temp.fresh(), 'description:Sam', 'a description edit is logged with its author');

-- The link
select pg_temp.act_as('c1');
select public.replace_todo_link(pg_temp.t(), pg_temp.h('link1'));
select is(pg_temp.fresh(), 'link_on:Alice', 'turning the link on is logged');
select public.replace_todo_link(pg_temp.t(), pg_temp.h('link2'));
select is(pg_temp.fresh(), 'link_replaced:Alice', 'replacing the link is one entry');
select pg_temp.act_as('c4');
select is(public.reject_share('link2'), true, 'Jo declines the link');
select is(pg_temp.fresh(), 'none', 'declining a link is not logged');
select pg_temp.act_as('c3');
select is(public.accept_share('link2'), true, 'Mia joins');
select is(pg_temp.fresh(), 'joined:Mia', 'joining with the link is logged');
select is((select count(*)::int from public.todo_activity where kind = 'accepted'), 1, 'a later joiner reads entries from before they joined');

-- What a member can learn
select is_empty(
  $$ select 1 from public.todo_activity a where to_jsonb(a)::text ilike '%@activity.test%' $$,
  'no column a member can select holds an address');
select is_empty(
  $$ select 1 from public.todo_activity a left join public.todo_invites i on i.id = a.invite_id where i.invited_email is not null $$,
  'joining to the invite gives a member no address');
select is_empty(
  $$ select 1 from public.todo_activity a where kind = 'declined' and (actor_id is not null or actor_name is not null or subject_id is not null or subject_name is not null) $$,
  'a decline carries nothing about who declined');
select throws_ok($$ insert into public.todo_activity (todo_id, kind) values (pg_temp.t(), 'done') $$, '42501', null, 'a member cannot add entries');
select throws_ok($$ update public.todo_activity set actor_name = 'x' $$, '42501', null, 'a member cannot change entries');
select throws_ok($$ delete from public.todo_activity $$, '42501', null, 'a member cannot delete entries');
select throws_ok($$ select private.log_activity(pg_temp.t(), 'done') $$, '42501', null, 'a member cannot call the logger');
select pg_temp.act_as('c1');
select isnt_empty(
  $$ select 1 from public.todo_activity a join public.todo_invites i on i.id = a.invite_id where a.kind = 'invited' and i.invited_email = 'sam@activity.test' $$,
  'the owner resolves the invited address');
select throws_ok($$ insert into public.todo_activity (todo_id, kind) values (pg_temp.t(), 'done') $$, '42501', null, 'nor can the owner add entries');
select throws_ok($$ delete from public.todo_activity $$, '42501', null, 'nor delete them');
select pg_temp.act_as('c4');
select is_empty('select 1 from public.todo_activity', 'an outsider reads nothing');

-- Leaving, rejoining, removal
select pg_temp.act_as('c3');
select public.leave_todo(pg_temp.t());
select is(pg_temp.fresh(), 'left:Mia', 'leaving is logged');
select is_empty('select 1 from public.todo_activity', 'someone who left reads nothing');
select public.accept_share('link2');
select is(pg_temp.fresh(), 'joined:Mia', 'rejoining is logged again');
select pg_temp.act_as('c1');
select public.invite_to_todo(pg_temp.t(), 'other@activity.test', pg_temp.h('other'));
select pg_temp.act_system();
update auth.users set email = 'other@activity.test' where id = pg_temp.uid('c3');
select pg_temp.fresh();
select pg_temp.act_as('c1');
select public.remove_member(pg_temp.t(), pg_temp.uid('c3'));
select is(pg_temp.fresh(), 'removed:Alice', 'a removal is one entry, with none for the invite it revokes');
select is((select subject_name from public.todo_activity where kind = 'removed'), 'Mia', 'the removal names who was removed');
select public.remove_member(pg_temp.t(), pg_temp.uid('c3'));
select is(pg_temp.fresh(), 'none', 'removing twice logs once');
select pg_temp.act_as('c3');
select is_empty('select 1 from public.todo_activity', 'a removed member reads nothing');
select pg_temp.act_as('c2');
select public.leave_todo(pg_temp.t());
select is(pg_temp.fresh(), 'left:Sam', 'the last member leaving is one entry, with none for the return to open');

-- The link going off
select pg_temp.act_as('c1');
select public.turn_off_todo_link(pg_temp.t());
select is(pg_temp.fresh(), 'link_off:Alice', 'turning the link off is logged');
select public.turn_off_todo_link(pg_temp.t());
select is(pg_temp.fresh(), 'none', 'turning it off twice logs once');

-- Deletion
delete from public.todos where id = pg_temp.t();
select pg_temp.act_system();
select is_empty($$ select 1 from public.todo_activity where todo_id = pg_temp.t() $$, 'activity is deleted with its todo');

select * from finish();
rollback;
