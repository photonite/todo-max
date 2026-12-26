begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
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
-- Lookups by title are kept to this test's users (ids starting 00000000-0000-0000-0000-): other data may share a title.
create function pg_temp.id(p text) returns uuid language sql security definer as
  $$ select id from public.todos where title = p and owner_id::text like '00000000-0000-0000-0000-%' $$;
create function pg_temp.inv(p text) returns uuid language sql security definer as
  $$ select id from public.todo_invites where invited_email = p $$;
create function pg_temp.pending() returns int language sql security definer as
  $$ select count(*)::int from public.todo_invite_assignees $$;
insert into auth.users (id, email, email_confirmed_at) values
  (pg_temp.uid('f1'), 'owner@assign.test', now()), (pg_temp.uid('f2'), 'guest@assign.test', now()), (pg_temp.uid('f3'), 'other@assign.test', now());
select pg_temp.act_as('f1');
insert into public.todos (owner_id, title) values (pg_temp.uid('f1'), 'party');
select public.add_subtask(pg_temp.id('party'), 'cake');
select public.invite_to_todo(pg_temp.id('party'), 'guest@assign.test', encode(sha256('g'::bytea), 'hex'));
select public.invite_to_todo(pg_temp.id('party'), 'no@assign.test', encode(sha256('n'::bytea), 'hex'));
select lives_ok($$ select public.set_invite_assigned(pg_temp.id('cake'), pg_temp.inv('guest@assign.test'), true) $$, 'a subtask can be assigned to someone invited above it');
select public.set_invite_assigned(pg_temp.id('party'), pg_temp.inv('no@assign.test'), true);
select is((select count(*)::int from public.todo_invite_assignees), 2, 'the owner sees both');
select pg_temp.act_as('f3');
select is((select count(*)::int from public.todo_invite_assignees), 0, 'an outsider sees neither');
select throws_ok($$ select public.set_invite_assigned(pg_temp.id('cake'), pg_temp.inv('guest@assign.test'), false) $$, '42501', null, 'and cannot change them');
select pg_temp.act_as('f1');
select public.withdraw_invite(pg_temp.inv('no@assign.test'));
select is(pg_temp.pending(), 1, 'withdrawing the invite drops its assignment');
select pg_temp.act_as('f2');
select ok(public.accept_share('g'), 'the invited person accepts');
select is((select user_id from public.todo_assignees where todo_id = pg_temp.id('cake')), pg_temp.uid('f2'), 'and is now assigned');
select is(pg_temp.pending(), 0, 'nothing is left pending');
select * from finish();
rollback;
