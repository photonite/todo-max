begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.act(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
create function pg_temp.h(p_token text) returns text language sql as
  $$ select encode(sha256(convert_to(p_token, 'UTF8')), 'hex') $$;
create function pg_temp.direct_count(p_todo uuid) returns bigint language sql security definer as
  $$ select count(*) from public.todo_members where todo_id = p_todo and ended_at is null $$;
create function pg_temp.join_activity_count(p_todo uuid) returns bigint language sql security definer as
  $$ select count(*) from public.todo_activity where todo_id = p_todo and kind in ('joined', 'accepted') $$;
create function pg_temp.notice_count(p_user uuid, p_todo uuid) returns bigint language sql security definer as
  $$ select count(*) from public.notifications where user_id = p_user and todo_id = p_todo $$;
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('af050000-0000-0000-0000-000000000001', 'access-owner@example.test', now(), '{"full_name":"Owner"}'),
  ('af050000-0000-0000-0000-000000000002', 'access-member@example.test', now(), '{"full_name":"Member"}'),
  ('af050000-0000-0000-0000-000000000003', 'access-other@example.test', now(), '{"full_name":"Other"}');
insert into public.boards (id, user_id, name, color, position) values
  ('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000001', 'Team', 'blue', 1);
insert into public.todos (id, owner_id, title) values
  ('af050000-0000-0000-0000-000000000021', 'af050000-0000-0000-0000-000000000001', 'Shared card'),
  ('af050000-0000-0000-0000-000000000022', 'af050000-0000-0000-0000-000000000001', 'Private card');
insert into public.board_cards (board_id, todo_id) values
  ('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000021');

select pg_temp.act('af050000-0000-0000-0000-000000000001');
select public.share_board('af050000-0000-0000-0000-000000000011');
select public.replace_board_link('af050000-0000-0000-0000-000000000011', pg_temp.h('access-link'));
select pg_temp.act('af050000-0000-0000-0000-000000000003');
select is_empty($$select id from public.get_shared_boards() where id = 'af050000-0000-0000-0000-000000000011'$$, 'a nonmember cannot see a shared board');
select is_empty($$select todo_id from public.board_cards where board_id = 'af050000-0000-0000-0000-000000000011'$$, 'a nonmember cannot see its common collection');
select is_empty($$select id from public.todos where id = 'af050000-0000-0000-0000-000000000021'$$, 'a nonmember cannot see a card solely through the board');
select pg_temp.act('af050000-0000-0000-0000-000000000002');
select is(public.accept_board_share('access-link'), true, 'member joins board');
select is((select status from public.todos where id = 'af050000-0000-0000-0000-000000000021'), 'open', 'joining leaves card status unchanged');
select is(pg_temp.direct_count('af050000-0000-0000-0000-000000000021'), 0::bigint, 'joining creates no direct todo membership');
select is(pg_temp.join_activity_count('af050000-0000-0000-0000-000000000021'), 0::bigint, 'joining a board creates no todo membership activity');
select is((select display_name from public.profiles where id = 'af050000-0000-0000-0000-000000000001'), 'Owner', 'a member can see the card owner profile');
select is_empty($$select id from public.todos where id = 'af050000-0000-0000-0000-000000000022'$$, 'board access does not expose unrelated cards');
select is((select count(*)::int from public.todo_overview() where todo_id = 'af050000-0000-0000-0000-000000000021'), 1, 'board card appears in the overview');
select is((select cardinality(people) from public.todo_overview() where todo_id = 'af050000-0000-0000-0000-000000000021'), 2, 'a board member is shown among the card''s people, with its owner');
insert into public.board_member_sorts (board_id, user_id, sort)
values ('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000002', 'custom');
select is((select sort from public.board_member_sorts where board_id = 'af050000-0000-0000-0000-000000000011'), 'custom', 'a member can choose a personal board sort');
select throws_ok($$insert into public.board_member_sorts (board_id, user_id, sort) values ('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000001', 'title')$$, '42501', null, 'a member cannot change another person sort');
create temporary table new_board_card as
  select public.create_board_card('af050000-0000-0000-0000-000000000011', 'New shared card', null, null, 'blue', 'plain', 'todo', null) as id;
select throws_ok($$select public.create_board_card('af050000-0000-0000-0000-000000000011', 'Invalid frame card', null, null, 'blue', 'plain', 'todo', 'invalid')$$, '23514', null, 'invalid styling rejects the whole new card');
select is_empty($$select id from public.todos where title = 'Invalid frame card'$$, 'a failed shared card creation leaves no personal card');
create temporary table member_child as
  select public.add_subtask('af050000-0000-0000-0000-000000000021', 'Member subtask') as id;
select pg_temp.act('af050000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.board_cards where todo_id = (select id from new_board_card)), 1, 'a member new card joins the common collection');
select is_empty($$select * from public.get_deletable_cards() where get_deletable_cards = (select id from member_child)$$, 'the deletion permissions hide another member shared subtask');
select is_empty($$delete from public.todos where id = (select id from member_child) returning id$$, 'a parent owner cannot directly delete another member subtask on a shared board');
select pg_temp.act('af050000-0000-0000-0000-000000000002');
select throws_ok($$select public.add_board_card('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000022')$$, '42501', null, 'a member cannot add a card they cannot access');
select pg_temp.act('af050000-0000-0000-0000-000000000001');
select lives_ok($$select public.add_board_card('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000022')$$, 'the owner adds an accessible card');
select pg_temp.act('af050000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.todos where id = 'af050000-0000-0000-0000-000000000022'), 1, 'adding the card grants board members access');
select throws_ok($$select public.remove_board_card('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000022')$$, '42501', null, 'a member cannot remove another person card');
select pg_temp.act('af050000-0000-0000-0000-000000000001');
select throws_ok($$select public.set_todo_status('af050000-0000-0000-0000-000000000021', 'in_progress')$$, '23514', null, 'the card owner cannot start their own unassigned open card through board access');
select lives_ok($$select public.remove_board_card('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000022')$$, 'the board owner can remove a card');
select pg_temp.act('af050000-0000-0000-0000-000000000002');
select is_empty($$select id from public.todos where id = 'af050000-0000-0000-0000-000000000022'$$, 'removing a card revokes board-derived access');
select lives_ok($$update public.todos set title = 'Updated' where id = 'af050000-0000-0000-0000-000000000021'$$, 'a board member can edit a card');
select is(public.set_todo_description('af050000-0000-0000-0000-000000000021', 'New description', 0), true, 'a board member can edit its description');
select throws_ok($$update public.todos set color = case when color = 'pink' then 'blue' else 'pink' end where id = 'af050000-0000-0000-0000-000000000021'$$, '42501', null, 'a board member cannot change a protected card color');
select lives_ok($$select public.set_todo_status('af050000-0000-0000-0000-000000000021', 'in_progress')$$, 'a board member starts an open card');
select is((select status from public.todos where id = 'af050000-0000-0000-0000-000000000021'), 'in_progress', 'starting sets the shared status');
select is(pg_temp.direct_count('af050000-0000-0000-0000-000000000021'), 0::bigint, 'starting does not create direct membership');

select pg_temp.act('af050000-0000-0000-0000-000000000003');
select is(public.accept_board_share('access-link'), true, 'another board member joins');
select public.add_comment('af050000-0000-0000-0000-000000000021', 'A board comment');
select is(pg_temp.notice_count('af050000-0000-0000-0000-000000000002', 'af050000-0000-0000-0000-000000000021'), 0::bigint, 'board-only members receive no per-todo notification');
select pg_temp.act('af050000-0000-0000-0000-000000000001');
select public.remove_board_member('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000003');
select pg_temp.act('af050000-0000-0000-0000-000000000003');
select is_empty($$select id from public.todos where id = 'af050000-0000-0000-0000-000000000021'$$, 'removing a board-only member revokes access');
select is_empty($$select id from public.todo_entries where todo_id = 'af050000-0000-0000-0000-000000000021'$$, 'removal also revokes access to card comments');
select is((select count(*)::int from public.board_access_events), 1, 'a removed member can receive their own access-change signal');
select is_empty($$select user_id from public.board_access_events where user_id <> 'af050000-0000-0000-0000-000000000003'$$, 'access-change signals are private');

select pg_temp.act('af050000-0000-0000-0000-000000000001');
select public.invite_to_todo('af050000-0000-0000-0000-000000000021', 'access-member@example.test', pg_temp.h('direct-invite'));
select pg_temp.act('af050000-0000-0000-0000-000000000002');
select is(public.get_share_preview('direct-invite') ->> 'state', 'available', 'board access does not make a direct invitation appear accepted');
select is(public.accept_share('direct-invite'), true, 'a board member can independently accept a direct share');
select is(pg_temp.direct_count('af050000-0000-0000-0000-000000000021'), 1::bigint, 'accepting creates a direct membership');
select pg_temp.act('af050000-0000-0000-0000-000000000001');
select public.remove_board_member('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000002');
select pg_temp.act('af050000-0000-0000-0000-000000000002');
select is((select count(*)::int from public.todos where id = 'af050000-0000-0000-0000-000000000021'), 1, 'direct access remains after board removal');
select is_empty($$select sort from public.board_member_sorts where board_id = 'af050000-0000-0000-0000-000000000011'$$, 'a removed member cannot read their board sort');

select pg_temp.act('af050000-0000-0000-0000-000000000001');
select lives_ok($$delete from public.todos where id = 'af050000-0000-0000-0000-000000000021'$$, 'the card owner can delete the parent and its subtasks');
select is_empty($$select id from public.todos where id = (select id from member_child)$$, 'deleting a parent cascades to another member subtask');

reset role;
select lives_ok($$delete from auth.users where id = 'af050000-0000-0000-0000-000000000003'$$, 'deleting an account with board membership succeeds');

select * from finish();
rollback;
