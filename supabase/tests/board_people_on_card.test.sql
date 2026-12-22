begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.act(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
create function pg_temp.assigned(p_todo uuid, p_user uuid) returns boolean language sql security definer as
  $$ select exists (select 1 from public.todo_assignees where todo_id = p_todo and user_id = p_user) $$;
create function pg_temp.shown(p_user uuid, p_todo uuid) returns int language plpgsql as $$
declare n int;
begin
  perform pg_temp.act(p_user);
  select cardinality(people) into n from public.todo_overview() where todo_id = p_todo;
  reset role;
  return n;
end;
$$;
grant execute on all functions in schema pg_temp to authenticated;

-- Owner Olga, board members Ana, Bob and Mia (Mia is also a direct member of the card), Xan on neither.
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('bc060000-0000-0000-0000-000000000001', 'bp-olga@example.test', now(), '{"full_name":"Olga"}'),
  ('bc060000-0000-0000-0000-000000000002', 'bp-ana@example.test', now(), '{"full_name":"Ana"}'),
  ('bc060000-0000-0000-0000-000000000003', 'bp-bob@example.test', now(), '{"full_name":"Bob"}'),
  ('bc060000-0000-0000-0000-000000000004', 'bp-mia@example.test', now(), '{"full_name":"Mia"}'),
  ('bc060000-0000-0000-0000-000000000005', 'bp-xan@example.test', now(), '{"full_name":"Xan"}'),
  ('bc060000-0000-0000-0000-000000000006', 'bp-pia@example.test', now(), '{"full_name":"Pia"}');
insert into public.boards (id, user_id, name, color, position, is_shared) values
  ('bc060000-0000-0000-0000-000000000011', 'bc060000-0000-0000-0000-000000000001', 'Trip', 'blue', 1, true),
  ('bc060000-0000-0000-0000-000000000012', 'bc060000-0000-0000-0000-000000000001', 'Home', 'green', 2, true);
insert into public.board_members (board_id, user_id) values
  ('bc060000-0000-0000-0000-000000000011', 'bc060000-0000-0000-0000-000000000002'),
  ('bc060000-0000-0000-0000-000000000011', 'bc060000-0000-0000-0000-000000000003'),
  ('bc060000-0000-0000-0000-000000000011', 'bc060000-0000-0000-0000-000000000004'),
  ('bc060000-0000-0000-0000-000000000012', 'bc060000-0000-0000-0000-000000000003');
insert into public.todos (id, owner_id, title) values
  ('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000001', 'Plan the trip'),
  ('bc060000-0000-0000-0000-000000000022', 'bc060000-0000-0000-0000-000000000001', 'Personal card'),
  ('bc060000-0000-0000-0000-000000000023', 'bc060000-0000-0000-0000-000000000001', 'Moving card'),
  ('bc060000-0000-0000-0000-000000000025', 'bc060000-0000-0000-0000-000000000001', 'Pia''s card');
insert into public.todos (id, owner_id, title, parent_id) values
  ('bc060000-0000-0000-0000-000000000024', 'bc060000-0000-0000-0000-000000000001', 'Book flights', 'bc060000-0000-0000-0000-000000000021');
insert into public.todo_members (todo_id, user_id) values
  ('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000004'),
  ('bc060000-0000-0000-0000-000000000025', 'bc060000-0000-0000-0000-000000000006');
insert into public.board_cards (board_id, todo_id) values
  ('bc060000-0000-0000-0000-000000000011', 'bc060000-0000-0000-0000-000000000021'),
  ('bc060000-0000-0000-0000-000000000011', 'bc060000-0000-0000-0000-000000000023'),
  ('bc060000-0000-0000-0000-000000000011', 'bc060000-0000-0000-0000-000000000025');

-- The list ------------------------------------------------------------------------------------
select is(pg_temp.shown('bc060000-0000-0000-0000-000000000001', 'bc060000-0000-0000-0000-000000000021'), 4,
  'the card shows its owner, its direct member and the board members, each once');
select is(pg_temp.shown('bc060000-0000-0000-0000-000000000002', 'bc060000-0000-0000-0000-000000000021'), 4,
  'a board member sees the same people');
select is(pg_temp.shown('bc060000-0000-0000-0000-000000000001', 'bc060000-0000-0000-0000-000000000024'), 4,
  'a subtask of a card on the board shows the board members too');
select is(pg_temp.shown('bc060000-0000-0000-0000-000000000001', 'bc060000-0000-0000-0000-000000000022'), 1,
  'a card on no shared board shows only its owner');
select is((select count(*)::int from private.people_on('bc060000-0000-0000-0000-000000000021')), 2,
  'people_on is unchanged, so board members still get no notifications through it');

select pg_temp.act('bc060000-0000-0000-0000-000000000001');
select is((select board_people from public.todo_overview() where todo_id = 'bc060000-0000-0000-0000-000000000021')::text[] @> array['bc060000-0000-0000-0000-000000000002']
  and not ((select board_people from public.todo_overview() where todo_id = 'bc060000-0000-0000-0000-000000000021')::text[] @> array['bc060000-0000-0000-0000-000000000005']),
  true, 'the overview says who is there through a board, so the card can label them');
select is((select cardinality(board_people) from public.todo_overview() where todo_id = 'bc060000-0000-0000-0000-000000000022'), 0,
  'a card on no shared board has none');
reset role;

-- Pia is only a direct member of a card on the board: she is named the people shown on it, but
-- gets nothing of the board itself.
select pg_temp.act('bc060000-0000-0000-0000-000000000006');
select is((select count(*)::int from public.profiles where id in ('bc060000-0000-0000-0000-000000000002', 'bc060000-0000-0000-0000-000000000003', 'bc060000-0000-0000-0000-000000000001')),
  3, 'a direct member outside the board can read the profiles of the people shown on her card');
select is_empty($$select id from public.boards where id = 'bc060000-0000-0000-0000-000000000011'$$, 'and still cannot see the board');
select pg_temp.act('bc060000-0000-0000-0000-000000000005');
select is((select count(*)::int from public.profiles where id in ('bc060000-0000-0000-0000-000000000002', 'bc060000-0000-0000-0000-000000000003')),
  0, 'someone on neither the card nor the board still cannot read them');
reset role;

-- Assigning -----------------------------------------------------------------------------------
select pg_temp.act('bc060000-0000-0000-0000-000000000001');
select lives_ok($$select public.assign_todo('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000002')$$,
  'a board member can be assigned');
select throws_ok($$select public.assign_todo('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000005')$$,
  '42501', null, 'someone on neither the card nor its board cannot be assigned');
select lives_ok($$select public.assign_todo('bc060000-0000-0000-0000-000000000024', 'bc060000-0000-0000-0000-000000000002')$$,
  'a board member can be assigned a subtask of a card on the board');
select lives_ok($$select public.assign_todo('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000004')$$,
  'a direct member who is also on the board can be assigned');
select lives_ok($$select public.assign_todo('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000003')$$,
  'Bob can be assigned');
reset role;
select is(pg_temp.assigned('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000002'), true, 'Ana is assigned');

-- Email -----------------------------------------------------------------------------------------
-- Ana was assigned by someone else, so she is emailed; a status email to her, who is not on the todo
-- for anything but being on the board, is still dropped.
insert into public.notifications (user_id, kind, todo_id, actor_name, todo_title, email_due_at)
values ('bc060000-0000-0000-0000-000000000002', 'started', 'bc060000-0000-0000-0000-000000000021', 'Olga', 'Plan the trip', now() - interval '1 minute');
update public.notifications set email_due_at = now() - interval '1 minute'
  where user_id = 'bc060000-0000-0000-0000-000000000002' and kind = 'assigned';
create temp table claimed as select * from public.claim_due_emails();
select is((select count(*)::int from claimed where kind = 'assigned' and email = 'bp-ana@example.test'), 2,
  'a board member who is assigned a todo is emailed about it, once for the card and once for its subtask');
select is((select count(*)::int from claimed where kind = 'started'), 0,
  'and not about anything else on it, because the board does not make them a recipient');

-- Leaving the board ---------------------------------------------------------------------------
set constraints all immediate;
update public.board_members set ended_at = now(), end_reason = 'left'
  where board_id = 'bc060000-0000-0000-0000-000000000011' and user_id in
    ('bc060000-0000-0000-0000-000000000002', 'bc060000-0000-0000-0000-000000000004');
set constraints all deferred;
select is(pg_temp.assigned('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000002'), false,
  'leaving the board clears the assignment');
select is(pg_temp.assigned('bc060000-0000-0000-0000-000000000024', 'bc060000-0000-0000-0000-000000000002'), false,
  'and the assignment of a subtask');
select is(pg_temp.assigned('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000004'), true,
  'a direct member keeps the assignment after leaving the board');
select is(pg_temp.shown('bc060000-0000-0000-0000-000000000001', 'bc060000-0000-0000-0000-000000000021'), 3,
  'the list loses Ana and keeps Mia');
select is(pg_temp.assigned('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000003'), true,
  'another member keeps theirs');

-- Moving the card off the board ---------------------------------------------------------------
-- Bob is also on the "Home" board, so he stays while the card is on it.
insert into public.board_cards (board_id, todo_id) values ('bc060000-0000-0000-0000-000000000012', 'bc060000-0000-0000-0000-000000000021');
set constraints all immediate;
delete from public.board_cards where board_id = 'bc060000-0000-0000-0000-000000000011' and todo_id = 'bc060000-0000-0000-0000-000000000021';
set constraints all deferred;
select is(pg_temp.assigned('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000003'), true,
  'a person on the card through a second board keeps the assignment');
select is(pg_temp.shown('bc060000-0000-0000-0000-000000000001', 'bc060000-0000-0000-0000-000000000021'), 3,
  'and the list is the owner, Mia and the second board''s members');
set constraints all immediate;
delete from public.board_cards where board_id = 'bc060000-0000-0000-0000-000000000012' and todo_id = 'bc060000-0000-0000-0000-000000000021';
set constraints all deferred;
select is(pg_temp.assigned('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000003'), false,
  'moved off every shared board, a board member''s assignment is cleared');
select is(pg_temp.shown('bc060000-0000-0000-0000-000000000001', 'bc060000-0000-0000-0000-000000000021'), 2,
  'the card is back to its owner and direct member');
select is(pg_temp.assigned('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000004'), true,
  'the direct member keeps theirs');
insert into public.board_cards (board_id, todo_id) values ('bc060000-0000-0000-0000-000000000011', 'bc060000-0000-0000-0000-000000000021');
select is(pg_temp.assigned('bc060000-0000-0000-0000-000000000021', 'bc060000-0000-0000-0000-000000000003'), false,
  'moving it back does not restore a cleared assignment');

-- Moving between two shared boards in one transaction -----------------------------------------
select pg_temp.act('bc060000-0000-0000-0000-000000000001');
select public.assign_todo('bc060000-0000-0000-0000-000000000023', 'bc060000-0000-0000-0000-000000000003');
reset role;
-- Bob is a member of both boards: the removal and the add are judged together.
delete from public.board_cards where board_id = 'bc060000-0000-0000-0000-000000000011' and todo_id = 'bc060000-0000-0000-0000-000000000023';
insert into public.board_cards (board_id, todo_id) values ('bc060000-0000-0000-0000-000000000012', 'bc060000-0000-0000-0000-000000000023');
set constraints all immediate;
select is(pg_temp.assigned('bc060000-0000-0000-0000-000000000023', 'bc060000-0000-0000-0000-000000000003'), true,
  'moving a card between two boards a person is on keeps their assignment');
set constraints all deferred;

-- Refreshing ----------------------------------------------------------------------------------
-- Pia is not on the board, yet when who is on her card changes, she is told so her list refreshes.
delete from public.board_access_events where user_id = 'bc060000-0000-0000-0000-000000000006';
set constraints all immediate;
update public.board_members set ended_at = now(), end_reason = 'removed'
  where board_id = 'bc060000-0000-0000-0000-000000000011' and user_id = 'bc060000-0000-0000-0000-000000000003';
select is((select count(*)::int from public.board_access_events where user_id = 'bc060000-0000-0000-0000-000000000006'), 1,
  'a person leaving the board refreshes a collaborator on a card there who is not on the board');
delete from public.board_access_events where user_id = 'bc060000-0000-0000-0000-000000000006';
delete from public.board_cards where board_id = 'bc060000-0000-0000-0000-000000000011' and todo_id = 'bc060000-0000-0000-0000-000000000025';
select is((select count(*)::int from public.board_access_events where user_id = 'bc060000-0000-0000-0000-000000000006'), 1,
  'and so does taking the card off the board');
select is((select count(*)::int from public.notifications where user_id = 'bc060000-0000-0000-0000-000000000006'), 0,
  'none of it notifies her');
set constraints all deferred;

select * from finish();
rollback;
