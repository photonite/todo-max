begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');
insert into public.todos (id, owner_id, title) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'A todo'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a', 'A second todo');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select lives_ok($$insert into public.todo_pins (todo_id) values ('10000000-0000-0000-0000-000000000001')$$, 'A pins own todo');
select is((select count(*)::int from public.todo_pins), 1, 'A reads own pin');
update public.todos set status = 'done' where id = '10000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.todo_pins), 1, 'a done todo stays pinned');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is_empty('select * from public.todo_pins', 'B cannot read A''s pins');
select throws_ok($$insert into public.todo_pins (user_id, todo_id) values ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000002')$$, '42501', null, 'B cannot create a pin for A');
select throws_ok($$insert into public.todo_pins (todo_id) values ('10000000-0000-0000-0000-000000000001')$$, '42501', null, 'B cannot pin A''s todo');
select is_empty('delete from public.todo_pins returning todo_id', 'B cannot remove A''s pins');

reset role;
select is((select count(*)::int from public.todo_pins where user_id = '00000000-0000-0000-0000-00000000000a'), 1, 'A''s pin is intact');
delete from public.todos where id = '10000000-0000-0000-0000-000000000001';
select is_empty($$select * from public.todo_pins where user_id = '00000000-0000-0000-0000-00000000000a'$$, 'deleting a todo removes its pins');

select * from finish();
rollback;
