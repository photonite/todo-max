begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'atomic-a@example.test'),
  ('00000000-0000-0000-0000-0000000000c2', 'atomic-b@example.test');
insert into public.boards (id, user_id, name, color, position) values
  ('20000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c1', 'Own', 'blue', 1),
  ('20000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000000c2', 'Private', 'pink', 1);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}', true);

select lives_ok(
  $$select public.create_personal_card('Atomic card', 'body', null, 'blue', 'plain', 'todo', 'heart', 'large', '20000000-0000-0000-0000-0000000000c1')$$,
  'creates a personal card with its appearance and placement'
);
select is((select color from public.todos where title = 'Atomic card'), 'blue', 'the card keeps its color');
select is((select frame from public.todo_frames where todo_id = (select id from public.todos where title = 'Atomic card')), 'heart', 'the frame is saved');
select is((select size from public.todo_sizes where todo_id = (select id from public.todos where title = 'Atomic card')), 'large', 'the size is saved');
select is((select board_id from public.todo_boards where todo_id = (select id from public.todos where title = 'Atomic card')), '20000000-0000-0000-0000-0000000000c1'::uuid, 'the board placement is saved');

select throws_ok(
  $$select public.create_personal_card('Bad frame', null, null, 'blue', 'plain', 'todo', 'invalid', null, null)$$,
  '23514', null, 'invalid appearance rejects the card'
);
select is_empty($$select id from public.todos where title = 'Bad frame'$$, 'a failed frame leaves no card');
select throws_ok(
  $$select public.create_personal_card('Private board', null, null, 'blue', 'plain', 'todo', 'heart', 'large', '20000000-0000-0000-0000-0000000000c2')$$,
  '42501', null, 'another person''s board cannot be used'
);
select is_empty($$select id from public.todos where title = 'Private board'$$, 'a failed placement leaves no card');
select lives_ok(
  $$select public.create_personal_card('Default board', null, null, 'yellow', 'plain', 'note', null, null, null)$$,
  'a note can be created without optional choices'
);
select is((select kind from public.todos where title = 'Default board'), 'note', 'the chosen kind is saved');

reset role;
set local role anon;
select throws_ok(
  $$select public.create_personal_card('Anonymous', null, null, 'blue', 'plain', 'todo', null, null, null)$$,
  '42501', null, 'anonymous callers cannot create cards'
);

select * from finish();
rollback;
