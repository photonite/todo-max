-- Other people's data, loaded before the database tests so a test that only passes on an empty database fails.
-- `npm run test:db:noise` loads it; CI runs that between starting Supabase and `npm run test:db`. It is outside supabase/tests/ so it is not run as a test.
-- Safe to run more than once: fixed ids (comment and notification ids are high numbers no sequence reaches), nothing inserted twice.
-- Adding a table with access tests? Give it a row here too.

insert into auth.users (id, email, raw_user_meta_data) values
  ('ee000000-0000-0000-0000-000000000001', 'noise-one@noise.test', '{"full_name":"Noise One"}'),
  ('ee000000-0000-0000-0000-000000000002', 'noise-two@noise.test', '{"full_name":"Noise Two"}')
on conflict do nothing;

-- Titles the tests use for their own fixtures, so a lookup by title alone finds two rows.
insert into public.todos (id, owner_id, title, kind, color) values
  ('ee100000-0000-0000-0000-000000000001', 'ee000000-0000-0000-0000-000000000001', 'trip', 'todo', 'yellow'),
  ('ee100000-0000-0000-0000-000000000002', 'ee000000-0000-0000-0000-000000000001', 'A todo', 'todo', 'pink'),
  ('ee100000-0000-0000-0000-000000000003', 'ee000000-0000-0000-0000-000000000002', 'groceries', 'note', 'blue')
on conflict do nothing;
insert into public.todos (id, owner_id, parent_id, title) values
  ('ee100000-0000-0000-0000-000000000004', 'ee000000-0000-0000-0000-000000000001', 'ee100000-0000-0000-0000-000000000001', 'A subtask')
on conflict do nothing;
insert into public.todo_members (todo_id, user_id) values
  ('ee100000-0000-0000-0000-000000000001', 'ee000000-0000-0000-0000-000000000002')
on conflict do nothing;

insert into public.boards (id, user_id, name, color, position) values
  ('ee200000-0000-0000-0000-000000000001', 'ee000000-0000-0000-0000-000000000001', 'Noise board', 'green', 1)
on conflict do nothing;
insert into public.todo_boards (user_id, todo_id, board_id) values
  ('ee000000-0000-0000-0000-000000000001', 'ee100000-0000-0000-0000-000000000002', 'ee200000-0000-0000-0000-000000000001')
on conflict do nothing;

insert into public.todo_frames (user_id, todo_id, frame) values
  ('ee000000-0000-0000-0000-000000000001', 'ee100000-0000-0000-0000-000000000001', 'moon'),
  ('ee000000-0000-0000-0000-000000000002', 'ee100000-0000-0000-0000-000000000001', 'sun')
on conflict do nothing;
insert into public.todo_sizes (user_id, todo_id, size) values
  ('ee000000-0000-0000-0000-000000000001', 'ee100000-0000-0000-0000-000000000001', 'small'),
  ('ee000000-0000-0000-0000-000000000002', 'ee100000-0000-0000-0000-000000000003', 'small')
on conflict do nothing;

insert into public.todo_pins (user_id, todo_id) values
  ('ee000000-0000-0000-0000-000000000001', 'ee100000-0000-0000-0000-000000000001')
on conflict do nothing;

insert into public.todo_entries (id, todo_id, author_id, author_name, body) overriding system value values
  (9000000001, 'ee100000-0000-0000-0000-000000000001', 'ee000000-0000-0000-0000-000000000002', 'Noise Two', 'Packed the bags'),
  (9000000002, 'ee100000-0000-0000-0000-000000000002', 'ee000000-0000-0000-0000-000000000001', 'Noise One', 'Done soon')
on conflict do nothing;

insert into public.notifications (id, user_id, kind, todo_id, actor_name, todo_title) overriding system value values
  (9000000001, 'ee000000-0000-0000-0000-000000000002', 'assigned', 'ee100000-0000-0000-0000-000000000001', 'Noise One', 'trip'),
  (9000000002, 'ee000000-0000-0000-0000-000000000001', 'accepted', 'ee100000-0000-0000-0000-000000000001', 'Noise Two', 'trip')
on conflict do nothing;
