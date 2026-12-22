begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.act(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
create function pg_temp.root() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
end;
$$;
create function pg_temp.placed(p_user uuid, p_todo uuid) returns text language sql security definer as
  $$ select coalesce(string_agg(place, ',' order by place), 'none') from (
       select 'focus' as place from public.todo_focus where user_id = p_user and todo_id = p_todo
       union all
       select board_id::text from public.todo_boards where user_id = p_user and todo_id = p_todo) x $$;
create function pg_temp.on_board(p_board uuid, p_todo uuid) returns boolean language sql security definer as
  $$ select exists (select 1 from public.board_cards where board_id = p_board and todo_id = p_todo) $$;
create function pg_temp.exists_todo(p_todo uuid) returns boolean language sql security definer as
  $$ select exists (select 1 from public.todos where id = p_todo) $$;
create function pg_temp.active(p_board uuid, p_user uuid) returns boolean language sql security definer as
  $$ select exists (select 1 from public.board_members where board_id = p_board and user_id = p_user and ended_at is null) $$;
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('fd010000-0000-0000-0000-000000000001', 'choice-owner@example.test', now(), '{"full_name":"Owner"}'),
  ('fd010000-0000-0000-0000-000000000002', 'choice-admin@example.test', now(), '{"full_name":"Admin"}'),
  ('fd010000-0000-0000-0000-000000000003', 'choice-member@example.test', now(), '{"full_name":"Member"}');
insert into public.boards (id, user_id, name, color, position, is_shared) values
  ('fd010000-0000-0000-0000-000000000101', 'fd010000-0000-0000-0000-000000000001', 'Team 1', 'blue', 1, true),
  ('fd010000-0000-0000-0000-000000000102', 'fd010000-0000-0000-0000-000000000001', 'Team 2', 'blue', 2, true),
  ('fd010000-0000-0000-0000-000000000103', 'fd010000-0000-0000-0000-000000000001', 'Team 3', 'blue', 3, true),
  ('fd010000-0000-0000-0000-000000000104', 'fd010000-0000-0000-0000-000000000001', 'Team 4', 'blue', 4, true),
  ('fd010000-0000-0000-0000-000000000105', 'fd010000-0000-0000-0000-000000000001', 'Team 5', 'blue', 5, true),
  ('fd010000-0000-0000-0000-000000000106', 'fd010000-0000-0000-0000-000000000001', 'Team 6', 'blue', 6, true),
  ('fd010000-0000-0000-0000-000000000107', 'fd010000-0000-0000-0000-000000000001', 'Team 7', 'blue', 7, true),
  ('fd010000-0000-0000-0000-000000000108', 'fd010000-0000-0000-0000-000000000001', 'Team 8', 'blue', 8, true);
insert into public.boards (id, user_id, name, color, position) values ('fd010000-0000-0000-0000-000000000120', 'fd010000-0000-0000-0000-000000000003', 'Home', 'green', 1), ('fd010000-0000-0000-0000-000000000121', 'fd010000-0000-0000-0000-000000000001', 'Mine', 'pink', 20);
insert into public.board_members (board_id, user_id, role) values
  ('fd010000-0000-0000-0000-000000000101', 'fd010000-0000-0000-0000-000000000003', 'member'),
  ('fd010000-0000-0000-0000-000000000102', 'fd010000-0000-0000-0000-000000000003', 'member'),
  ('fd010000-0000-0000-0000-000000000103', 'fd010000-0000-0000-0000-000000000003', 'member'),
  ('fd010000-0000-0000-0000-000000000104', 'fd010000-0000-0000-0000-000000000003', 'member'),
  ('fd010000-0000-0000-0000-000000000105', 'fd010000-0000-0000-0000-000000000003', 'member'),
  ('fd010000-0000-0000-0000-000000000106', 'fd010000-0000-0000-0000-000000000003', 'member'),
  ('fd010000-0000-0000-0000-000000000107', 'fd010000-0000-0000-0000-000000000003', 'member'),
  ('fd010000-0000-0000-0000-000000000108', 'fd010000-0000-0000-0000-000000000003', 'member'),
  ('fd010000-0000-0000-0000-000000000106', 'fd010000-0000-0000-0000-000000000002', 'admin'),
  ('fd010000-0000-0000-0000-000000000107', 'fd010000-0000-0000-0000-000000000002', 'admin'),
  ('fd010000-0000-0000-0000-000000000108', 'fd010000-0000-0000-0000-000000000002', 'admin');
insert into public.todos (id, owner_id, title) values
  ('fd010000-0000-0000-0000-000000000201', 'fd010000-0000-0000-0000-000000000003', 'Card 1'),
  ('fd010000-0000-0000-0000-000000000202', 'fd010000-0000-0000-0000-000000000003', 'Card 2'),
  ('fd010000-0000-0000-0000-000000000203', 'fd010000-0000-0000-0000-000000000003', 'Card 3'),
  ('fd010000-0000-0000-0000-000000000204', 'fd010000-0000-0000-0000-000000000003', 'Card 4'),
  ('fd010000-0000-0000-0000-000000000212', 'fd010000-0000-0000-0000-000000000001', 'Card 12'),
  ('fd010000-0000-0000-0000-000000000205', 'fd010000-0000-0000-0000-000000000003', 'Card 5'),
  ('fd010000-0000-0000-0000-000000000206', 'fd010000-0000-0000-0000-000000000002', 'Card 6'),
  ('fd010000-0000-0000-0000-000000000216', 'fd010000-0000-0000-0000-000000000001', 'Card 16'),
  ('fd010000-0000-0000-0000-000000000226', 'fd010000-0000-0000-0000-000000000003', 'Card 26'),
  ('fd010000-0000-0000-0000-000000000207', 'fd010000-0000-0000-0000-000000000001', 'Card 7'),
  ('fd010000-0000-0000-0000-000000000208', 'fd010000-0000-0000-0000-000000000001', 'Card 8');
insert into public.todos (id, owner_id, title, parent_id) values ('fd010000-0000-0000-0000-000000000240', 'fd010000-0000-0000-0000-000000000001', 'Sub of 4', 'fd010000-0000-0000-0000-000000000204');
insert into public.board_cards (board_id, todo_id) values
  ('fd010000-0000-0000-0000-000000000101', 'fd010000-0000-0000-0000-000000000201'),
  ('fd010000-0000-0000-0000-000000000102', 'fd010000-0000-0000-0000-000000000202'),
  ('fd010000-0000-0000-0000-000000000103', 'fd010000-0000-0000-0000-000000000203'),
  ('fd010000-0000-0000-0000-000000000104', 'fd010000-0000-0000-0000-000000000204'),
  ('fd010000-0000-0000-0000-000000000105', 'fd010000-0000-0000-0000-000000000205'),
  ('fd010000-0000-0000-0000-000000000102', 'fd010000-0000-0000-0000-000000000212'),
  ('fd010000-0000-0000-0000-000000000106', 'fd010000-0000-0000-0000-000000000206'),
  ('fd010000-0000-0000-0000-000000000106', 'fd010000-0000-0000-0000-000000000216'),
  ('fd010000-0000-0000-0000-000000000106', 'fd010000-0000-0000-0000-000000000226'),
  ('fd010000-0000-0000-0000-000000000107', 'fd010000-0000-0000-0000-000000000207'),
  ('fd010000-0000-0000-0000-000000000108', 'fd010000-0000-0000-0000-000000000208');

select pg_temp.act('fd010000-0000-0000-0000-000000000003');
select lives_ok($$select public.leave_board('fd010000-0000-0000-0000-000000000101')$$, 'a member can leave and keep their cards on the board');
select ok(pg_temp.on_board('fd010000-0000-0000-0000-000000000101', 'fd010000-0000-0000-0000-000000000201') and not pg_temp.active('fd010000-0000-0000-0000-000000000101', 'fd010000-0000-0000-0000-000000000003'), 'the card stays on the board and the member is out');
select is(pg_temp.placed('fd010000-0000-0000-0000-000000000003', 'fd010000-0000-0000-0000-000000000201'), 'none', 'and has no placement, so it is in Unsorted');
select lives_ok($$select public.leave_board('fd010000-0000-0000-0000-000000000102', 'focus')$$, 'a member can leave and take their cards to Focus');
select ok(not pg_temp.on_board('fd010000-0000-0000-0000-000000000102', 'fd010000-0000-0000-0000-000000000202') and pg_temp.on_board('fd010000-0000-0000-0000-000000000102', 'fd010000-0000-0000-0000-000000000212'), 'their card leaves the board and the owner''s stays');
select is(pg_temp.placed('fd010000-0000-0000-0000-000000000003', 'fd010000-0000-0000-0000-000000000202'), 'focus', 'on Focus');
select lives_ok($$select public.leave_board('fd010000-0000-0000-0000-000000000103', 'board', 'fd010000-0000-0000-0000-000000000120')$$, 'a member can leave and take their cards to a board');
select ok(not pg_temp.on_board('fd010000-0000-0000-0000-000000000103', 'fd010000-0000-0000-0000-000000000203'), 'the card leaves the shared board');
select is(pg_temp.placed('fd010000-0000-0000-0000-000000000003', 'fd010000-0000-0000-0000-000000000203'), 'fd010000-0000-0000-0000-000000000120', 'and is on their board');
select lives_ok($$select public.leave_board('fd010000-0000-0000-0000-000000000104', 'delete')$$, 'a member can leave and delete their cards');
select ok(not pg_temp.exists_todo('fd010000-0000-0000-0000-000000000204') and not pg_temp.exists_todo('fd010000-0000-0000-0000-000000000240'), 'the card and a subtask owned by someone else are gone');
select throws_ok($$select public.leave_board('fd010000-0000-0000-0000-000000000105', 'sideways')$$, '22023', null, 'a choice that does not exist is refused');
select throws_ok($$select public.leave_board('fd010000-0000-0000-0000-000000000105', 'board', 'fd010000-0000-0000-0000-000000000121')$$, '42501', null, 'and so is another person''s board');
select throws_ok($$select public.leave_board('fd010000-0000-0000-0000-000000000105', 'board', 'fd010000-0000-0000-0000-000000000108')$$, '42501', null, 'or a shared board');
select ok(pg_temp.active('fd010000-0000-0000-0000-000000000105', 'fd010000-0000-0000-0000-000000000003'), 'a refused leave leaves them a member');
select lives_ok($$select public.leave_board('fd010000-0000-0000-0000-000000000105', 'unsorted')$$, 'a member can leave and leave their cards with no board');
select ok(not pg_temp.on_board('fd010000-0000-0000-0000-000000000105', 'fd010000-0000-0000-0000-000000000205') and not pg_temp.active('fd010000-0000-0000-0000-000000000105', 'fd010000-0000-0000-0000-000000000003'), 'the card is off the board and the member is out');
select ok(pg_temp.exists_todo('fd010000-0000-0000-0000-000000000205'), 'the card still exists');
select is(pg_temp.placed('fd010000-0000-0000-0000-000000000003', 'fd010000-0000-0000-0000-000000000205'), 'none', 'so it is in Unsorted');
select pg_temp.act('fd010000-0000-0000-0000-000000000002');
select lives_ok($$select public.delete_shared_board('fd010000-0000-0000-0000-000000000106', 'delete')$$, 'an admin can delete a board and delete their own cards');
select ok(not pg_temp.exists_todo('fd010000-0000-0000-0000-000000000206') and pg_temp.exists_todo('fd010000-0000-0000-0000-000000000216') and pg_temp.exists_todo('fd010000-0000-0000-0000-000000000226'), 'only the admin''s cards are deleted');
select is(pg_temp.placed('fd010000-0000-0000-0000-000000000001', 'fd010000-0000-0000-0000-000000000216'), 'none', 'the others are left with no board');
select throws_ok($$select public.delete_shared_board('fd010000-0000-0000-0000-000000000107', 'sideways')$$, '22023', null, 'a choice that does not exist is refused when deleting');
select pg_temp.act('fd010000-0000-0000-0000-000000000001');
select lives_ok($$select public.delete_shared_board('fd010000-0000-0000-0000-000000000107', 'focus')$$, 'an owner can delete a board and take their cards to Focus');
select is(pg_temp.placed('fd010000-0000-0000-0000-000000000001', 'fd010000-0000-0000-0000-000000000207'), 'focus', 'they are on Focus');
select lives_ok($$select public.delete_shared_board('fd010000-0000-0000-0000-000000000108', 'board', 'fd010000-0000-0000-0000-000000000121')$$, 'or to a board');
select is(pg_temp.placed('fd010000-0000-0000-0000-000000000001', 'fd010000-0000-0000-0000-000000000208'), 'fd010000-0000-0000-0000-000000000121', 'where they are');
select lives_ok($$select public.delete_shared_board('fd010000-0000-0000-0000-000000000105')$$, 'the default choice leaves the cards with no board');
select * from finish();
rollback;
