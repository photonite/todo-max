begin;
create extension if not exists pgtap with schema extensions;
select plan(63);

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
create function pg_temp.hash(t text) returns text language sql as
  $$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
create function pg_temp.state(t text) returns text language sql as
  $$ select public.get_share_preview(t) ->> 'state' $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- a1 owner, b1 recipient, c1 outsider
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'alice@sharing.test', now(), '{"full_name":"Alice"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'sam@sharing.test',   now(), '{"name":"Sam"}'),
  ('00000000-0000-0000-0000-0000000000c1', 'carl@sharing.test',  now(), '{}');
insert into public.todos (id, owner_id, title, description) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a1', 'flights', 'window seat'),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000a1', 'hotel', null),
  ('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000a1', 'finished', null);
update public.todos set status = 'done' where id = '20000000-0000-0000-0000-000000000003';

-- 1.1 profiles
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'), 'Alice', 'name from full_name');
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000b1'), 'Sam', 'name from name');
select is((select display_name from public.profiles where id = '00000000-0000-0000-0000-0000000000c1'), 'Someone', 'fallback is not the email');
select is_empty($$select id from auth.users except select id from public.profiles$$, 'every existing user has a profile');
select pg_temp.act_as('c1');
select results_eq('select display_name from public.profiles', array['Someone'], 'unconnected users see only themselves');

-- shares: creation
select throws_ok($$insert into public.todo_shares (todo_id, mode, token_hash) values ('20000000-0000-0000-0000-000000000001', 'link', pg_temp.hash('evil'))$$, '42501', null, 'non-owner cannot share');
select pg_temp.act_as('a1');
select lives_ok($$insert into public.todo_shares (todo_id, mode, token_hash) values ('20000000-0000-0000-0000-000000000001', 'link', pg_temp.hash('link1'))$$, 'owner creates a link share');
select throws_ok($$insert into public.todo_shares (todo_id, mode, token_hash) values ('20000000-0000-0000-0000-000000000001', 'link', pg_temp.hash('link-dup'))$$, '23505', null, 'second active share refused');
select lives_ok($$insert into public.todo_shares (todo_id, mode, token_hash, invited_email) values ('20000000-0000-0000-0000-000000000002', 'invite', pg_temp.hash('invite1'), 'Sam@Sharing.test')$$, 'owner creates an invite');
select lives_ok($$insert into public.todo_shares (todo_id, mode, token_hash) values ('20000000-0000-0000-0000-000000000003', 'link', pg_temp.hash('link-done'))$$, 'owner shares a done todo');
select throws_ok($$insert into public.todo_shares (todo_id, mode, token_hash, recipient_id) values ('20000000-0000-0000-0000-000000000001', 'link', pg_temp.hash('x'), '00000000-0000-0000-0000-0000000000c1')$$, '42501', null, 'owner cannot assign a recipient directly');
select throws_ok($$update public.todo_shares set recipient_id = '00000000-0000-0000-0000-0000000000c1'$$, '42501', null, 'shares cannot be updated directly');

-- 2.1 preview
select pg_temp.act_anon();
select is(public.get_share_preview('link1'), '{"state":"available","title":"flights","sender":"Alice"}'::jsonb, 'anon link preview has title and sender, nothing else');
select is(public.get_share_preview('invite1'), '{"state":"invite_signed_out"}'::jsonb, 'anon invite preview reveals nothing');
select is(pg_temp.state('nope'), 'unavailable', 'unknown token');
select throws_ok('select * from public.todos', '42501', null, 'anon cannot read todos');
select throws_ok('select * from public.todo_shares', '42501', null, 'anon cannot read shares');
select throws_ok($$select public.accept_share('link1')$$, '42501', null, 'anon cannot accept');
select throws_ok($$select public.set_todo_status('20000000-0000-0000-0000-000000000001', 'done')$$, '42501', null, 'anon cannot set status');
select throws_ok($$select public.set_todo_description('20000000-0000-0000-0000-000000000001', 'x', 0)$$, '42501', null, 'anon cannot set description');
select pg_temp.act_as('c1');
select is(public.get_share_preview('invite1'), '{"state":"invite_wrong_account","masked_email":"S***@Sharing.test"}'::jsonb, 'wrong account sees only a masked address');
select pg_temp.act_as('b1');
select is(pg_temp.state('invite1'), 'available', 'matching account sees the invite, case-insensitively');
select is_empty('select * from public.todos', 'nothing is readable before accepting');

-- 2.2 accept
select pg_temp.act_as('a1');
select is(public.accept_share('link1'), false, 'owner cannot accept their own share');
select is(pg_temp.state('link1'), 'owner', 'owner preview');
select pg_temp.act_as('c1');
select is(public.accept_share('invite1'), false, 'email mismatch cannot accept');
select pg_temp.act_as('b1');
select is(public.accept_share('link1'), true, 'first acceptance succeeds');
select is((select status from public.todos where title = 'flights'), 'accepted', 'accepting sets accepted, not in_progress');
select is(pg_temp.state('link1'), 'accepted_by_you', 'recipient preview');
select is(public.accept_share('link-done'), true, 'a done todo can be accepted');
select is((select status from public.todos where title = 'finished'), 'done', 'accepting a done todo leaves it done');
select pg_temp.act_as('c1');
select is(public.accept_share('link1'), false, 'second acceptance fails');
select is(pg_temp.state('link1'), 'unavailable', 'accepted link is unavailable to others');

-- 1.2 recipient and outsider access
select is_empty('select * from public.todos', 'outsider reads no todos');
select is_empty('select * from public.todo_shares', 'outsider reads no shares');
select throws_ok($$select public.set_todo_status('20000000-0000-0000-0000-000000000001', 'done')$$, '42501', null, 'outsider cannot set status');
select throws_ok($$select public.revoke_share('20000000-0000-0000-0000-000000000001')$$, '42501', null, 'outsider cannot revoke');
select pg_temp.act_as('b1');
select results_eq('select title from public.todos order by title', array['finished', 'flights'], 'recipient reads accepted todos only');
select results_eq('select display_name from public.profiles order by 1', array['Alice', 'Sam'], 'connected profiles are readable');
select lives_ok($$insert into public.todo_pins (todo_id) values ('20000000-0000-0000-0000-000000000001')$$, 'recipient can pin a shared todo');

-- 2.4 recipient cannot touch protected fields
select is_empty($$update public.todos set title = 'hacked', due_date = '2030-01-01' returning id$$, 'recipient cannot change title or due date');
select is_empty($$delete from public.todos returning id$$, 'recipient cannot delete');
select throws_ok($$select public.revoke_share('20000000-0000-0000-0000-000000000001')$$, '42501', null, 'recipient cannot manage the share');

-- 2.3 transitions
select pg_temp.act_as('a1');
select throws_ok($$select public.set_todo_status('20000000-0000-0000-0000-000000000001', 'in_progress')$$, '23514', null, 'owner cannot start on the recipient''s behalf');
select throws_ok($$update public.todos set status = 'in_progress' where title = 'flights'$$, '23514', null, 'owner cannot start with a direct update either');
select pg_temp.act_as('b1');
select lives_ok($$select public.set_todo_status('20000000-0000-0000-0000-000000000001', 'in_progress')$$, 'recipient starts');
select throws_ok($$select public.set_todo_status('20000000-0000-0000-0000-000000000001', 'open')$$, '23514', null, 'cannot go to open while shared');
select lives_ok($$select public.set_todo_status('20000000-0000-0000-0000-000000000001', 'done')$$, 'recipient completes');
select pg_temp.act_as('a1');
select lives_ok($$select public.set_todo_status('20000000-0000-0000-0000-000000000001', 'accepted')$$, 'owner reopens to accepted');
select lives_ok($$select public.set_todo_status('20000000-0000-0000-0000-000000000001', 'done')$$, 'owner completes from accepted');
select pg_temp.act_as('b1');
select lives_ok($$select public.set_todo_status('20000000-0000-0000-0000-000000000001', 'accepted')$$, 'recipient reopens to accepted');

-- 1.3 + 2.4 descriptions and history
select is_empty('select * from public.todo_description_history', 'status changes add no history');
select is(public.set_todo_description('20000000-0000-0000-0000-000000000001', 'aisle seat', 0), true, 'recipient edits the description');
select pg_temp.act_as('a1');
select is(public.set_todo_description('20000000-0000-0000-0000-000000000001', 'overwrite', 0), false, 'a stale version is refused');
select is(public.set_todo_description('20000000-0000-0000-0000-000000000001', '  ', 1), true, 'owner clears it with the current version');
select results_eq('select author_name, previous, next from public.todo_description_history order by id',
  $$values ('Alice'::text, 'aisle seat'::text, null::text) union all select 'Sam', 'window seat', 'aisle seat' order by 1 desc$$, 'both edits are recorded with their authors');
select throws_ok($$select public.set_todo_description('20000000-0000-0000-0000-000000000001', repeat('a', 2001), 2)$$, '23514', null, 'over-length description refused');
select throws_ok($$delete from public.todo_description_history$$, '42501', null, 'history cannot be edited');
select pg_temp.act_as('c1');
select is_empty('select * from public.todo_description_history', 'outsider reads no history');

-- revoke
select pg_temp.act_as('a1');
select public.revoke_share('20000000-0000-0000-0000-000000000001');
select results_eq($$select status from public.todos where title = 'flights'$$, array['open'], 'revoking an unfinished todo returns it to open');
select pg_temp.act_as('b1');
select is_empty($$select 1 from public.todos where title = 'flights' union all select 1 from public.todo_description_history$$, 'former recipient loses the todo and its history');
select is(pg_temp.state('link1'), 'unavailable', 'revoked token is unavailable');
select pg_temp.act_as('a1');
select public.revoke_share('20000000-0000-0000-0000-000000000003');
select results_eq($$select status from public.todos where title = 'finished'$$, array['done'], 'revoking a done todo leaves it done');

select * from finish();
rollback;
