begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (id, email) values
  ('af020000-0000-0000-0000-000000000001', 'shared-board-owner@example.test'),
  ('af020000-0000-0000-0000-000000000002', 'shared-board-member@example.test');
insert into public.todos (id, owner_id, title) values
  ('af020000-0000-0000-0000-000000000011', 'af020000-0000-0000-0000-000000000001', 'Personal card');
insert into public.boards (id, user_id, name, color, sort, position) values
  ('af020000-0000-0000-0000-000000000021', 'af020000-0000-0000-0000-000000000001', 'Private board', 'blue', 'title', 1);
insert into public.todo_boards (user_id, todo_id, board_id) values
  ('af020000-0000-0000-0000-000000000001', 'af020000-0000-0000-0000-000000000011', 'af020000-0000-0000-0000-000000000021');
insert into public.todo_frames (user_id, todo_id, frame) values
  ('af020000-0000-0000-0000-000000000001', 'af020000-0000-0000-0000-000000000011', 'marker');
insert into public.todo_sizes (user_id, todo_id, size) values
  ('af020000-0000-0000-0000-000000000001', 'af020000-0000-0000-0000-000000000011', 'large');

select is((select share_order from public.boards where id = 'af020000-0000-0000-0000-000000000021'), false, 'shared ordering is off by default');
select is((select share_styling from public.boards where id = 'af020000-0000-0000-0000-000000000021'), false, 'shared styling is off by default');
select is_empty($$select * from public.board_members where board_id = 'af020000-0000-0000-0000-000000000021'$$, 'a new board has no members');
select is_empty($$select * from public.board_cards where board_id = 'af020000-0000-0000-0000-000000000021'$$, 'a personal placement does not grant shared access');
select is((select sort from public.boards where id = 'af020000-0000-0000-0000-000000000021'), 'title', 'the personal sort is retained');
select is((select frame from public.todo_frames where todo_id = 'af020000-0000-0000-0000-000000000011'), 'marker', 'the personal frame is retained');
select is((select size from public.todo_sizes where todo_id = 'af020000-0000-0000-0000-000000000011'), 'large', 'the personal size is retained');
update public.boards set share_order = true where id = 'af020000-0000-0000-0000-000000000021';
select is((select share_styling from public.boards where id = 'af020000-0000-0000-0000-000000000021'), false, 'order sharing does not enable styling');
update public.boards set share_order = false, share_styling = true where id = 'af020000-0000-0000-0000-000000000021';
select is((select share_order from public.boards where id = 'af020000-0000-0000-0000-000000000021'), false, 'styling can be enabled without order sharing');
select lives_ok($$insert into public.board_members (board_id, user_id, role) values ('af020000-0000-0000-0000-000000000021', 'af020000-0000-0000-0000-000000000002', 'admin')$$, 'an admin role can be stored');
insert into public.board_member_sorts (board_id, user_id, sort) values
  ('af020000-0000-0000-0000-000000000021', 'af020000-0000-0000-0000-000000000001', 'title'),
  ('af020000-0000-0000-0000-000000000021', 'af020000-0000-0000-0000-000000000002', 'custom');
select is((select sort from public.board_member_sorts where board_id = 'af020000-0000-0000-0000-000000000021' and user_id = 'af020000-0000-0000-0000-000000000001'), 'title', 'the owner has a personal sort choice');
select is((select sort from public.board_member_sorts where board_id = 'af020000-0000-0000-0000-000000000021' and user_id = 'af020000-0000-0000-0000-000000000002'), 'custom', 'a member can choose My order independently');
select throws_ok($$update public.board_members set role = 'owner' where board_id = 'af020000-0000-0000-0000-000000000021'$$, '23514', null, 'the owner role cannot be assigned as membership');
select throws_ok($$insert into public.board_links (board_id, token_hash) values ('af020000-0000-0000-0000-000000000021', 'invalid')$$, '23514', null, 'link tokens must be hashed');
select lives_ok($$insert into public.board_cards (board_id, todo_id, shared_pinned, shared_frame, shared_size) values ('af020000-0000-0000-0000-000000000021', 'af020000-0000-0000-0000-000000000011', true, 'heart', 'small')$$, 'shared presentation is stored separately');
select is((select frame from public.todo_frames where todo_id = 'af020000-0000-0000-0000-000000000011'), 'marker', 'shared frame leaves the personal frame unchanged');
select is((select size from public.todo_sizes where todo_id = 'af020000-0000-0000-0000-000000000011'), 'large', 'shared size leaves the personal size unchanged');
set local role authenticated;
select is((select count(*)::int from public.board_cards), 0, 'a caller who is not on the board sees none of its cards');
select throws_ok($$select * from public.board_links$$, '42501', null, 'link hashes are not readable by clients');

select * from finish();
rollback;
