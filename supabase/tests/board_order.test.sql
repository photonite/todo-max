begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test'),
  ('00000000-0000-0000-0000-00000000000d', 'd@example.test');
insert into public.todos (id, owner_id, title) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'One'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a', 'Two');
insert into public.todo_members (todo_id, user_id) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select lives_ok($$insert into public.todo_positions (todo_id, position) values ('10000000-0000-0000-0000-000000000001', 0), ('10000000-0000-0000-0000-000000000002', 1024)$$, 'a person arranges their todos');
select lives_ok($$update public.todo_positions set position = 2048 where todo_id = '10000000-0000-0000-0000-000000000001'$$, 'and moves one');
select lives_ok($$insert into public.board_preferences (sort) values ('custom')$$, 'chooses a sort');
select throws_ok($$update public.board_preferences set sort = 'random'$$, '23514', null, 'an unknown sort is refused');
select lives_ok($$update public.board_preferences set drop_pins = 'pin'$$, 'chooses what dropping across the pins does');
select throws_ok($$update public.board_preferences set drop_pins = 'both'$$, '23514', null, 'an unknown choice is refused');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is_empty('select * from public.todo_positions', 'a member does not see the owner''s arrangement');
select is_empty('select * from public.board_preferences', 'nor the owner''s sort');
select lives_ok($$insert into public.todo_positions (todo_id, position) values ('10000000-0000-0000-0000-000000000001', 5)$$, 'a member arranges the todo for themselves');
select throws_ok($$insert into public.todo_positions (todo_id, position) values ('10000000-0000-0000-0000-000000000002', 5)$$, '42501', null, 'but not one they cannot see');
select throws_ok($$insert into public.todo_positions (user_id, todo_id, position) values ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 5)$$, '42501', null, 'nobody arranges on someone else''s behalf');
select throws_ok($$insert into public.board_preferences (user_id, sort) values ('00000000-0000-0000-0000-00000000000a', 'title')$$, '42501', null, 'nor sorts for someone else');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}', true);
select is_empty('delete from public.todo_positions returning todo_id', 'an outsider removes nobody''s positions');

reset role;
select is((select count(*)::int from public.todo_positions where user_id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b')), 3, 'all three positions are intact');
select is_empty($$select 1 from pg_publication_tables where tablename in ('todo_positions', 'board_preferences')$$, 'neither is broadcast over realtime');
delete from public.todos where id = '10000000-0000-0000-0000-000000000001';
select is((select count(*)::int from public.todo_positions where user_id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b')), 1, 'deleting a todo removes its positions');

select * from finish();
rollback;
