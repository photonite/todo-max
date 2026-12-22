begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.act(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
-- Where a card is for a person: 'none' (Unsorted), or its places in order: 'focus' and board ids.
create function pg_temp.placed(p_user uuid, p_todo uuid) returns text language sql security definer as
  $$ select coalesce(string_agg(place, ',' order by place), 'none') from (
       select 'focus' as place from public.todo_focus where user_id = p_user and todo_id = p_todo
       union all
       select board_id::text from public.todo_boards where user_id = p_user and todo_id = p_todo) x $$;
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('fc010000-0000-0000-0000-000000000001', 'focus-owner@example.test', now(), '{"full_name":"Owner"}'),
  ('fc010000-0000-0000-0000-000000000002', 'focus-direct@example.test', now(), '{"full_name":"Direct"}'),
  ('fc010000-0000-0000-0000-000000000003', 'focus-member@example.test', now(), '{"full_name":"Member"}');
insert into public.boards (id, user_id, name, color, position, is_shared) values
  ('fc010000-0000-0000-0000-000000000011', 'fc010000-0000-0000-0000-000000000001', 'Team', 'blue', 1, true);
insert into public.boards (id, user_id, name, color, position) values
  ('fc010000-0000-0000-0000-000000000012', 'fc010000-0000-0000-0000-000000000001', 'Home', 'green', 2),
  ('fc010000-0000-0000-0000-000000000013', 'fc010000-0000-0000-0000-000000000001', 'Work', 'pink', 3);
insert into public.board_members (board_id, user_id) values ('fc010000-0000-0000-0000-000000000011', 'fc010000-0000-0000-0000-000000000003');
-- 21: the owner's own card, 22: made on the shared board, 23: added to it later, 24: shared directly, 25: a subtask of 21
insert into public.todos (id, owner_id, title, created_at) values
  ('fc010000-0000-0000-0000-000000000021', 'fc010000-0000-0000-0000-000000000001', 'Own', now() - interval '2 days'),
  ('fc010000-0000-0000-0000-000000000022', 'fc010000-0000-0000-0000-000000000001', 'Made there', now() - interval '2 days'),
  ('fc010000-0000-0000-0000-000000000023', 'fc010000-0000-0000-0000-000000000001', 'Added later', now() - interval '2 days'),
  ('fc010000-0000-0000-0000-000000000024', 'fc010000-0000-0000-0000-000000000001', 'Shared directly', now() - interval '2 days');
insert into public.todos (id, owner_id, title, parent_id) values
  ('fc010000-0000-0000-0000-000000000025', 'fc010000-0000-0000-0000-000000000001', 'Subtask', 'fc010000-0000-0000-0000-000000000021');
insert into public.board_cards (board_id, todo_id, created_at) values
  ('fc010000-0000-0000-0000-000000000011', 'fc010000-0000-0000-0000-000000000022', now() - interval '2 days'),
  ('fc010000-0000-0000-0000-000000000011', 'fc010000-0000-0000-0000-000000000023', now() - interval '1 day'),
  ('fc010000-0000-0000-0000-000000000011', 'fc010000-0000-0000-0000-000000000024', now() - interval '1 day');
insert into public.todo_members (todo_id, user_id) values ('fc010000-0000-0000-0000-000000000024', 'fc010000-0000-0000-0000-000000000002');

-- The migration's backfill, run on this data.
insert into public.todo_focus (user_id, todo_id)
select t.owner_id, t.id from public.todos t
where t.parent_id is null
  and not exists (select 1 from public.todo_boards b where b.user_id = t.owner_id and b.todo_id = t.id)
  and not exists (select 1 from public.board_cards bc where bc.todo_id = t.id and bc.created_at <= t.created_at + interval '5 seconds')
union
select m.user_id, m.todo_id from public.todo_members m
join public.todos t on t.id = m.todo_id
where m.ended_at is null and t.parent_id is null
  and not exists (select 1 from public.todo_boards b where b.user_id = m.user_id and b.todo_id = m.todo_id)
on conflict (user_id, todo_id) do nothing;

select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', 'fc010000-0000-0000-0000-000000000021'), 'focus', 'an owner''s own card stays on Focus');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', 'fc010000-0000-0000-0000-000000000022'), 'none', 'a card made on a shared board moves to Unsorted');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', 'fc010000-0000-0000-0000-000000000023'), 'focus', 'a card added to a shared board later stays on Focus');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000002', 'fc010000-0000-0000-0000-000000000024'), 'focus', 'a direct member keeps the card on Focus');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000003', 'fc010000-0000-0000-0000-000000000023'), 'none', 'a card seen only through a shared board moves to Unsorted');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', 'fc010000-0000-0000-0000-000000000025'), 'none', 'a subtask has no placement of its own');

-- A card made on Focus is placed there; a card made on a board is placed on it.
select pg_temp.act('fc010000-0000-0000-0000-000000000001');
create temp table made as select public.create_personal_card('On Focus', null, null, 'yellow', 'plain', 'todo', null, null, null) as id;
grant select on made to authenticated;
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', (select id from made)), 'focus', 'a card made on Focus is placed on Focus');
create temp table made_home as select public.create_personal_card('On Home', null, null, 'yellow', 'plain', 'todo', null, null, 'fc010000-0000-0000-0000-000000000012') as id;
grant select on made_home to authenticated;
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', (select id from made_home)), 'fc010000-0000-0000-0000-000000000012', 'a card made on a board is placed on it');

-- Placing: add, take off, move; a card can be on several boards.
select lives_ok($$select public.place_todo((select id from made_home), null, 'focus')$$, 'a card can be put on Focus as well');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', (select id from made_home)), 'fc010000-0000-0000-0000-000000000012,focus', 'and is then on both');
select lives_ok($$select public.place_todo((select id from made_home), 'fc010000-0000-0000-0000-000000000012', null)$$, 'a card can be taken off a board');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', (select id from made_home)), 'focus', 'and stays on the other');
select lives_ok($$select public.place_todo((select id from made_home), 'focus', 'fc010000-0000-0000-0000-000000000012')$$, 'a card can be moved');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', (select id from made_home)), 'fc010000-0000-0000-0000-000000000012', 'it leaves one place and is on the other');
select lives_ok($$select public.place_todo((select id from made_home), 'fc010000-0000-0000-0000-000000000012', null)$$, 'and taken off its last board');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', (select id from made_home)), 'none', 'it is in Unsorted');
select lives_ok($$select public.place_todo((select id from made_home), null, 'fc010000-0000-0000-0000-000000000012')$$, 'a card in Unsorted can be placed');
select lives_ok($$select public.place_todo((select id from made_home), null, 'fc010000-0000-0000-0000-000000000012')$$, 'and placing it again changes nothing');
select throws_ok($$select public.place_todo('fc010000-0000-0000-0000-000000000021', null, 'fc010000-0000-0000-0000-000000000099')$$, '42501', null, 'a board that is not there is refused');

-- A card made on a shared board has no placement, for anyone.
select pg_temp.act('fc010000-0000-0000-0000-000000000003');
create temp table made_shared as select public.create_board_card('fc010000-0000-0000-0000-000000000011', 'On the team board', null, null, 'yellow', 'plain', 'todo', null) as id;
grant select on made_shared to authenticated;
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000003', (select id from made_shared)), 'none', 'a card made on a shared board has no placement for its maker');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', (select id from made_shared)), 'none', 'or for the other members');
select throws_ok($$select public.place_todo((select id from made_shared), null, 'fc010000-0000-0000-0000-000000000012')$$, '42501', null, 'and nobody places a card on someone else''s board');

-- Deleting a personal board keeps its cards: those on no other board go to Focus.
select pg_temp.act('fc010000-0000-0000-0000-000000000001');
select lives_ok($$select public.place_todo('fc010000-0000-0000-0000-000000000021', 'focus', 'fc010000-0000-0000-0000-000000000012')$$, 'a card is moved onto Home');
select lives_ok($$select public.place_todo('fc010000-0000-0000-0000-000000000023', 'focus', 'fc010000-0000-0000-0000-000000000012')$$, 'and another');
select lives_ok($$select public.place_todo('fc010000-0000-0000-0000-000000000023', null, 'fc010000-0000-0000-0000-000000000013')$$, 'which is also put on Work');
select lives_ok($$select public.delete_board('fc010000-0000-0000-0000-000000000012')$$, 'a personal board can be deleted');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', 'fc010000-0000-0000-0000-000000000021'), 'focus', 'a card that was only on it is on Focus, not Unsorted');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', 'fc010000-0000-0000-0000-000000000023'), 'fc010000-0000-0000-0000-000000000013', 'a card on another board stays there only');
select throws_ok($$select public.delete_board('fc010000-0000-0000-0000-000000000011')$$, '42501', null, 'a shared board is not deleted this way');
select pg_temp.act('fc010000-0000-0000-0000-000000000003');
select throws_ok($$select public.delete_board('fc010000-0000-0000-0000-000000000013')$$, '42501', null, 'and nobody else''s board is deleted');

-- A leftover placement of a card the person can no longer see does not stop a board being deleted.
reset role;
insert into public.boards (id, user_id, name, color, position) values ('fc010000-0000-0000-0000-000000000014', 'fc010000-0000-0000-0000-000000000001', 'Old', 'blue', 4);
insert into public.todos (id, owner_id, title) values ('fc010000-0000-0000-0000-000000000090', 'fc010000-0000-0000-0000-000000000003', 'Not theirs');
insert into public.todo_boards (user_id, todo_id, board_id) values ('fc010000-0000-0000-0000-000000000001', 'fc010000-0000-0000-0000-000000000090', 'fc010000-0000-0000-0000-000000000014');
select pg_temp.act('fc010000-0000-0000-0000-000000000001');
select lives_ok($$select public.delete_board('fc010000-0000-0000-0000-000000000014')$$, 'a board with a card they cannot see on it can be deleted');
select is(pg_temp.placed('fc010000-0000-0000-0000-000000000001', 'fc010000-0000-0000-0000-000000000090'), 'none', 'and that card is not put on their Focus');

select * from finish();
rollback;
