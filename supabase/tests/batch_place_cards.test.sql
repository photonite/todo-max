begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.act(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
create function pg_temp.on_board(p_board uuid, p_todo uuid) returns boolean language sql security definer as
  $$ select exists (select 1 from public.board_cards where board_id = p_board and todo_id = p_todo)
         or exists (select 1 from public.todo_boards where board_id = p_board and todo_id = p_todo) $$;
grant execute on all functions in schema pg_temp to authenticated;

-- 1 owns the shared board Team and cards 21, 22; 2 is a member who owns 23; 2 also has personal boards Home and Work.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('bc010000-0000-0000-0000-000000000001', 'batch-owner@example.test', now(), '{"full_name":"Owner"}'),
  ('bc010000-0000-0000-0000-000000000002', 'batch-member@example.test', now(), '{"full_name":"Member"}');
insert into public.boards (id, user_id, name, color, position, is_shared) values
  ('bc010000-0000-0000-0000-000000000011', 'bc010000-0000-0000-0000-000000000001', 'Team', 'blue', 1, true);
insert into public.boards (id, user_id, name, color, position) values
  ('bc010000-0000-0000-0000-000000000012', 'bc010000-0000-0000-0000-000000000002', 'Home', 'green', 1),
  ('bc010000-0000-0000-0000-000000000013', 'bc010000-0000-0000-0000-000000000002', 'Work', 'pink', 2);
insert into public.board_members (board_id, user_id) values ('bc010000-0000-0000-0000-000000000011', 'bc010000-0000-0000-0000-000000000002');
insert into public.todos (id, owner_id, title) values
  ('bc010000-0000-0000-0000-000000000021', 'bc010000-0000-0000-0000-000000000001', 'Theirs one'),
  ('bc010000-0000-0000-0000-000000000022', 'bc010000-0000-0000-0000-000000000001', 'Theirs two'),
  ('bc010000-0000-0000-0000-000000000023', 'bc010000-0000-0000-0000-000000000002', 'Mine');
insert into public.todos (id, owner_id, title, parent_id) values
  ('bc010000-0000-0000-0000-000000000024', 'bc010000-0000-0000-0000-000000000002', 'Sub', 'bc010000-0000-0000-0000-000000000023');
insert into public.board_cards (board_id, todo_id) values
  ('bc010000-0000-0000-0000-000000000011', 'bc010000-0000-0000-0000-000000000021'),
  ('bc010000-0000-0000-0000-000000000011', 'bc010000-0000-0000-0000-000000000022'),
  ('bc010000-0000-0000-0000-000000000011', 'bc010000-0000-0000-0000-000000000023');

select pg_temp.act('bc010000-0000-0000-0000-000000000002');

-- Taking cards off a shared board: only the member's own card goes.
select results_eq(
  $$select todo_id, outcome from public.place_cards(array['bc010000-0000-0000-0000-000000000021', 'bc010000-0000-0000-0000-000000000023']::uuid[], 'bc010000-0000-0000-0000-000000000011', null) order by todo_id$$,
  $$values ('bc010000-0000-0000-0000-000000000021'::uuid, 'skipped'), ('bc010000-0000-0000-0000-000000000023'::uuid, 'done')$$,
  'a member takes off their own card and the one that is not theirs is skipped');
select ok(pg_temp.on_board('bc010000-0000-0000-0000-000000000011', 'bc010000-0000-0000-0000-000000000021'), 'the skipped card stays on the board');
select ok(not pg_temp.on_board('bc010000-0000-0000-0000-000000000011', 'bc010000-0000-0000-0000-000000000023'), 'the own card is off it');

-- Adding to a personal board, with one card already there.
select lives_ok($$insert into public.todo_boards (todo_id, board_id) values ('bc010000-0000-0000-0000-000000000022', 'bc010000-0000-0000-0000-000000000012')$$, 'a card the member can see is put on Home');
select results_eq(
  $$select todo_id, outcome, took_off, put_on from public.place_cards(array['bc010000-0000-0000-0000-000000000022', 'bc010000-0000-0000-0000-000000000023']::uuid[], null, 'bc010000-0000-0000-0000-000000000012') order by todo_id$$,
  $$values ('bc010000-0000-0000-0000-000000000022'::uuid, 'already', false, false), ('bc010000-0000-0000-0000-000000000023'::uuid, 'done', false, true)$$,
  'adding reports a card already there apart from one put on');

-- Moving between personal boards.
select results_eq(
  $$select todo_id, outcome, took_off, put_on from public.place_cards(array['bc010000-0000-0000-0000-000000000023']::uuid[], 'bc010000-0000-0000-0000-000000000012', 'bc010000-0000-0000-0000-000000000013')$$,
  $$values ('bc010000-0000-0000-0000-000000000023'::uuid, 'done', true, true)$$,
  'a move takes off one board and puts on the other');
select ok(pg_temp.on_board('bc010000-0000-0000-0000-000000000013', 'bc010000-0000-0000-0000-000000000023') and not pg_temp.on_board('bc010000-0000-0000-0000-000000000012', 'bc010000-0000-0000-0000-000000000023'), 'the card is on Work and not Home');

-- Adding to a shared board, which any member may do.
select results_eq(
  $$select outcome from public.place_cards(array['bc010000-0000-0000-0000-000000000023']::uuid[], null, 'bc010000-0000-0000-0000-000000000011')$$,
  $$values ('done')$$, 'a member adds their card to the shared board');

select results_eq(
  $$select outcome from public.place_cards(array['bc010000-0000-0000-0000-000000000024']::uuid[], null, 'bc010000-0000-0000-0000-000000000012')$$,
  $$values ('skipped')$$, 'a subtask follows its parent and is skipped');

-- What the call refuses as a whole.
select throws_ok($$select * from public.place_cards(array['bc010000-0000-0000-0000-000000000023']::uuid[], 'focus', 'focus')$$, '22023', null, 'the same place on both sides');
select throws_ok($$select * from public.place_cards(array(select gen_random_uuid() from generate_series(1, 201)), null, 'focus')$$, '22023', null, 'more than 200 cards');

select pg_temp.act('bc010000-0000-0000-0000-000000000001');
select throws_ok($$select * from public.place_cards(array['bc010000-0000-0000-0000-000000000021']::uuid[], null, 'bc010000-0000-0000-0000-000000000012')$$, '42501', null, 'someone else''s personal board');

select * from finish();
rollback;
