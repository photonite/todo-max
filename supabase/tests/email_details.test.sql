begin;
select plan(13);

create function pg_temp.act_as(p text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000' || p, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
create function pg_temp.act_system() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000d1', 'alice@details.test', now(), '{"full_name":"Alice"}'),
  ('00000000-0000-0000-0000-0000000000d2', 'sam@details.test', now(), '{"full_name":"Sam"}'),
  ('00000000-0000-0000-0000-0000000000d3', 'da.na@gmail.com', now(), '{"full_name":"Dana"}');

insert into public.todos (id, owner_id, title, description, due_date, color) values
  ('10000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d1', 'the wedding', 'outdoors, 80 people', '2027-06-12', 'blue');
insert into public.todos (owner_id, parent_id, title, status, created_at) values
  ('00000000-0000-0000-0000-0000000000d1', '10000000-0000-0000-0000-0000000000d1', 'flights', 'done', now() - interval '2 minutes'),
  ('00000000-0000-0000-0000-0000000000d1', '10000000-0000-0000-0000-0000000000d1', 'cake', 'open', now() - interval '1 minute');
insert into public.todo_members (todo_id, user_id) values ('10000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d2');
delete from public.notifications;

select pg_temp.act_as('d2');
select public.add_comment('10000000-0000-0000-0000-0000000000d1', 'first');
select public.add_comment('10000000-0000-0000-0000-0000000000d1', 'second');
select public.add_comment('10000000-0000-0000-0000-0000000000d1', 'third');
select public.add_comment('10000000-0000-0000-0000-0000000000d1', 'fourth');
select pg_temp.act_system();
update public.todo_entries set body = null, deleted_at = now() where body = 'third';
update public.notifications set email_due_at = now() - interval '1 second';

create temp table claimed as select * from public.claim_due_emails();
select is((select count(*)::int from claimed), 1, 'one email is due');
select is((select details ->> 'color' from claimed), 'blue', 'it carries the color');
select is((select details ->> 'description' from claimed), 'outdoors, 80 people', 'the description');
select is((select details ->> 'due_date' from claimed), '2027-06-12', 'the due date');
select is((select details -> 'subtasks' from claimed), '[{"done":true,"title":"flights"},{"done":false,"title":"cake"}]'::jsonb, 'subtasks with their ticks');
select is((select (details ->> 'subtask_count')::int from claimed), 2, 'how many subtasks');
select is((select details -> 'comments' from claimed), '[{"body":"first","author":"Sam"},{"body":"second","author":"Sam"},{"body":"fourth","author":"Sam"}]'::jsonb, 'the latest three comments that still exist, oldest first');

delete from public.notifications;
select pg_temp.act_as('d1');
select public.add_comment('10000000-0000-0000-0000-0000000000d1', 'for sam');
select pg_temp.act_system();
update public.notifications set email_due_at = now() - interval '1 second';
delete from public.todo_members where user_id = '00000000-0000-0000-0000-0000000000d2';
select is((select count(*)::int from public.claim_due_emails()), 0, 'nothing for someone who is no longer on it');

insert into public.todo_invites (id, todo_id, invited_email, token_hash) values
  ('20000000-0000-0000-0000-0000000000d1', '10000000-0000-0000-0000-0000000000d1', 'dana@gmail.com', repeat('a', 64)),
  ('20000000-0000-0000-0000-0000000000d2', '10000000-0000-0000-0000-0000000000d1', 'new@details.test', repeat('b', 64));
insert into public.todo_invite_assignees (todo_id, invite_id)
  select id, '20000000-0000-0000-0000-0000000000d2' from public.todos where title = 'cake' and owner_id::text like '00000000-0000-0000-0000-%';
select ok(public.invite_has_account('20000000-0000-0000-0000-0000000000d1'), 'an invited address with an account, dots aside');
select ok(not public.invite_has_account('20000000-0000-0000-0000-0000000000d2'), 'an invited address without one');

select pg_temp.act_as('d1');
select throws_ok($$ select public.invite_has_account('20000000-0000-0000-0000-0000000000d1') $$, '42501', null, 'authenticated cannot look up accounts');
select is(public.claim_invite_email('20000000-0000-0000-0000-0000000000d2') - 'email' - 'sender',
  '{"status":"send","title":"the wedding","assigned":"cake"}'::jsonb, 'an invite claim carries the title and what it assigns');
select set_config('role', 'anon', true);
select throws_ok($$ select public.invite_has_account('20000000-0000-0000-0000-0000000000d1') $$, '42501', null, 'anon cannot look up accounts');

select * from finish();
rollback;
