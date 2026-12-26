begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.test'),
  ('00000000-0000-0000-0000-00000000000d', 'd@example.test');
insert into public.todos (id, owner_id, title) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'A todo');
insert into public.todos (id, owner_id, parent_id, title) values
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'A subtask');
insert into public.todo_members (todo_id, user_id) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000c');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select lives_ok($$insert into public.todo_sizes (todo_id, size) values ('10000000-0000-0000-0000-000000000001', 'large')$$, 'the owner sizes their todo');
select lives_ok($$update public.todo_sizes set size = 'small'$$, 'and changes the size');
select throws_ok($$update public.todo_sizes set size = 'gold'$$, '23514', null, 'an unknown size is refused');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is_empty('select * from public.todo_sizes', 'a member does not see the owner''s size');
select lives_ok($$insert into public.todo_sizes (todo_id, size) values ('10000000-0000-0000-0000-000000000001', 'small')$$, 'a member sizes the todo for themselves');
select is((select string_agg(size, ',') from public.todo_sizes), 'small', 'and sees only their own');
select throws_ok($$insert into public.todo_sizes (user_id, todo_id, size) values ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000002', 'large')$$, '42501', null, 'nobody sizes on someone else''s behalf');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select lives_ok($$insert into public.todo_sizes (todo_id, size) values ('10000000-0000-0000-0000-000000000002', 'large')$$, 'someone invited to a subtask sizes it');
select throws_ok($$insert into public.todo_sizes (todo_id, size) values ('10000000-0000-0000-0000-000000000001', 'large')$$, '42501', null, 'but not the todo above it');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}', true);
select throws_ok($$insert into public.todo_sizes (todo_id, size) values ('10000000-0000-0000-0000-000000000001', 'large')$$, '42501', null, 'an outsider sizes nothing');
select is_empty('delete from public.todo_sizes returning todo_id', 'and removes nobody''s sizes');

reset role;
-- Only this test's todos: other data may be in the database.
select is((select count(*)::int from public.todo_sizes where todo_id in ('10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002')), 3, 'all three sizes are intact');
select is_empty($$select 1 from pg_publication_tables where tablename = 'todo_sizes'$$, 'sizes are not broadcast over realtime');
delete from public.todos where id = '10000000-0000-0000-0000-000000000001';
select is_empty($$select * from public.todo_sizes where todo_id in ('10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002')$$, 'deleting a todo removes its sizes');

select * from finish();
rollback;
