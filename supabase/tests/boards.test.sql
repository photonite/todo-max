begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'bd-a@example.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'bd-b@example.test');
insert into public.todos (id, owner_id, title) values
  ('10000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1', 'Mia todo'),
  ('10000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b1', 'Ana todo');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select lives_ok($$insert into public.boards (id, name, color, position) values ('20000000-0000-0000-0000-0000000000a1', 'Home', 'blue', 1)$$, 'a person adds a board');
select throws_ok($$insert into public.boards (name, color, position) values ('  home ', 'pink', 2)$$, '23505', null, 'a name is unique without regard to case or spaces');
select throws_ok($$insert into public.boards (name, color, position) values ('', 'pink', 2)$$, '23514', null, 'a name is not empty');
select throws_ok($$insert into public.boards (name, color, position) values (repeat('x', 41), 'pink', 2)$$, '23514', null, 'a name is at most 40 characters');
select throws_ok($$insert into public.boards (name, color, position) values ('Odd', 'red', 2)$$, '23514', null, 'a color is one of the paper colors');
select lives_ok($$insert into public.boards (name, color, position) select 'B' || g, 'green', g + 1 from generate_series(1, 10) g$$, 'up to eleven boards besides the default');
select throws_ok($$insert into public.boards (name, color, position) values ('One too many', 'green', 99)$$, '23514', null, 'and no more');

select lives_ok($$insert into public.todo_boards (todo_id, board_id) values ('10000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-0000000000a1')$$, 'a person puts their todo on a board');
select throws_ok($$insert into public.todo_boards (todo_id, board_id) values ('10000000-0000-0000-0000-0000000000b1', '20000000-0000-0000-0000-0000000000a1')$$, '42501', null, 'but not a todo they cannot see');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is_empty('select * from public.boards', 'someone else sees none of their boards');
select is_empty('select * from public.todo_boards', 'or where their todos are');
select throws_ok($$insert into public.todo_boards (todo_id, board_id) values ('10000000-0000-0000-0000-0000000000b1', '20000000-0000-0000-0000-0000000000a1')$$, '42501', null, 'and cannot use their board');
select throws_ok($$insert into public.boards (user_id, name, color, position) values ('00000000-0000-0000-0000-0000000000a1', 'Sneaky', 'blue', 1)$$, '42501', null, 'or make one for them');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$update public.boards set name = 'House', color = 'lilac', sort = 'title' where id = '20000000-0000-0000-0000-0000000000a1'$$, 'a board can be renamed, recolored and sorted');
select lives_ok($$delete from public.boards where id = '20000000-0000-0000-0000-0000000000a1'$$, 'and deleted');
select is_empty($$select * from public.todo_boards$$, 'which puts its todos back on the default board');
select is((select count(*)::int from public.todos), 1, 'and keeps them');

select * from finish();
rollback;
