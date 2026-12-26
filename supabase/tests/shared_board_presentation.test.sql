begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.act(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email, email_confirmed_at) values
  ('af050000-0000-0000-0000-000000000001', 'pres-owner@example.test', now()),
  ('af050000-0000-0000-0000-000000000002', 'pres-member@example.test', now()),
  ('af050000-0000-0000-0000-000000000003', 'pres-outsider@example.test', now());
insert into public.boards (id, user_id, name, color, position) values
  ('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000001', 'Team', 'blue', 1);
insert into public.todos (id, owner_id, title) values
  ('af050000-0000-0000-0000-000000000021', 'af050000-0000-0000-0000-000000000001', 'First'),
  ('af050000-0000-0000-0000-000000000022', 'af050000-0000-0000-0000-000000000001', 'Second'),
  ('af050000-0000-0000-0000-000000000023', 'af050000-0000-0000-0000-000000000001', 'Third');
insert into public.todo_boards (user_id, todo_id, board_id)
  select 'af050000-0000-0000-0000-000000000001', id, 'af050000-0000-0000-0000-000000000011' from public.todos
  where owner_id = 'af050000-0000-0000-0000-000000000001';
select pg_temp.act('af050000-0000-0000-0000-000000000001');
select public.share_board('af050000-0000-0000-0000-000000000011');
reset role;
insert into public.board_members (board_id, user_id) values ('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000002');
-- The owner's own way of seeing the board, and the member's.
insert into public.todo_pins (user_id, todo_id) values ('af050000-0000-0000-0000-000000000001', 'af050000-0000-0000-0000-000000000023');
insert into public.todo_positions (user_id, todo_id, position) values
  ('af050000-0000-0000-0000-000000000001', 'af050000-0000-0000-0000-000000000023', 0),
  ('af050000-0000-0000-0000-000000000001', 'af050000-0000-0000-0000-000000000021', 1024),
  ('af050000-0000-0000-0000-000000000002', 'af050000-0000-0000-0000-000000000022', 0);
insert into public.todo_frames (user_id, todo_id, frame) values
  ('af050000-0000-0000-0000-000000000001', 'af050000-0000-0000-0000-000000000021', 'marker'),
  ('af050000-0000-0000-0000-000000000002', 'af050000-0000-0000-0000-000000000021', 'dashed');
insert into public.todo_sizes (user_id, todo_id, size) values ('af050000-0000-0000-0000-000000000001', 'af050000-0000-0000-0000-000000000021', 'large');

select is((select share_order or share_styling from public.boards where id = 'af050000-0000-0000-0000-000000000011'), false, 'both options start off');

select pg_temp.act('af050000-0000-0000-0000-000000000002');
select throws_ok($$select public.set_board_sharing('af050000-0000-0000-0000-000000000011', true, null)$$, '42501', null, 'a member cannot turn shared order on');
select throws_ok($$select public.set_shared_pin('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000021', true)$$, '42501', null, 'a shared pin is refused while shared order is off');
select throws_ok($$select public.set_shared_frame('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000021', 'stars')$$, '42501', null, 'a shared frame is refused while shared styling is off');
select pg_temp.act('af050000-0000-0000-0000-000000000003');
select throws_ok($$select public.set_board_sharing('af050000-0000-0000-0000-000000000011', true, true)$$, '42501', null, 'an outsider cannot turn them on');

select pg_temp.act('af050000-0000-0000-0000-000000000001');
select lives_ok($$select public.set_board_sharing('af050000-0000-0000-0000-000000000011', p_share_order => true)$$, 'the owner turns shared order on');
select is((select share_styling from public.boards where id = 'af050000-0000-0000-0000-000000000011'), false, 'styling is independent of order');
select is((select shared_pinned from public.board_cards where todo_id = 'af050000-0000-0000-0000-000000000023'), true, 'the owner pins are the starting shared pins');
select is((select shared_position from public.board_cards where todo_id = 'af050000-0000-0000-0000-000000000021'), 1024::double precision, 'the owner order is the starting shared order');
select is((select shared_frame from public.board_cards where todo_id = 'af050000-0000-0000-0000-000000000021'), null, 'styling was not shared');

select pg_temp.act('af050000-0000-0000-0000-000000000002');
select lives_ok($$select public.set_shared_pin('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000022', true)$$, 'a member pins a card for everyone');
select lives_ok($$select public.arrange_shared_cards('af050000-0000-0000-0000-000000000011', array['af050000-0000-0000-0000-000000000021','af050000-0000-0000-0000-000000000022','af050000-0000-0000-0000-000000000023']::uuid[])$$, 'a member arranges the shared order');
select is((select array_agg(todo_id order by shared_position) from public.board_cards where board_id = 'af050000-0000-0000-0000-000000000011' and shared_pinned), array['af050000-0000-0000-0000-000000000022','af050000-0000-0000-0000-000000000023']::uuid[], 'pinned cards come first, in the given order');
select is((select todo_id from public.board_cards where board_id = 'af050000-0000-0000-0000-000000000011' and not shared_pinned), 'af050000-0000-0000-0000-000000000021'::uuid, 'the other card follows');
select throws_ok($$select public.arrange_shared_cards('af050000-0000-0000-0000-000000000011', array['af050000-0000-0000-0000-000000000099']::uuid[])$$, '22023', null, 'a card that is not on the board cannot be arranged');
select is((select count(*)::int from public.todo_positions where user_id = 'af050000-0000-0000-0000-000000000002'), 1, 'the member personal order was not touched');
select pg_temp.act('af050000-0000-0000-0000-000000000003');
select throws_ok($$select public.arrange_shared_cards('af050000-0000-0000-0000-000000000011', array['af050000-0000-0000-0000-000000000021']::uuid[])$$, '42501', null, 'an outsider cannot arrange');

select pg_temp.act('af050000-0000-0000-0000-000000000001');
select lives_ok($$select public.set_board_sharing('af050000-0000-0000-0000-000000000011', p_share_styling => true)$$, 'the owner turns shared styling on');
select is((select shared_frame from public.board_cards where todo_id = 'af050000-0000-0000-0000-000000000021'), 'marker', 'the owner frame is the starting shared frame');
select is((select shared_size from public.board_cards where todo_id = 'af050000-0000-0000-0000-000000000021'), 'large', 'the owner size is the starting shared size');
select pg_temp.act('af050000-0000-0000-0000-000000000002');
select lives_ok($$select public.set_shared_frame('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000021', 'stars')$$, 'a member frames a card for everyone');
select lives_ok($$select public.set_shared_size('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000021', 'small')$$, 'a member sizes a card for everyone');
select throws_ok($$select public.set_shared_frame('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000021', 'nope')$$, '23514', null, 'an unknown frame is refused');
select is((select frame from public.todo_frames where user_id = 'af050000-0000-0000-0000-000000000002' and todo_id = 'af050000-0000-0000-0000-000000000021'), 'dashed', 'the member personal frame was not touched');

select pg_temp.act('af050000-0000-0000-0000-000000000001');
select lives_ok($$select public.set_board_sharing('af050000-0000-0000-0000-000000000011', false, false)$$, 'the owner turns both off');
select is((select count(*)::int from public.board_cards where board_id = 'af050000-0000-0000-0000-000000000011' and (shared_pinned or shared_position is not null or shared_frame is not null or shared_size is not null)), 0, 'the shared values are cleared');
select is((select count(*)::int from public.todo_pins where user_id = 'af050000-0000-0000-0000-000000000001'), 1, 'the owner personal pin is still there');
select is((select count(*)::int from public.todo_positions where user_id = 'af050000-0000-0000-0000-000000000001'), 2, 'the owner personal order is still there');
select pg_temp.act('af050000-0000-0000-0000-000000000002');
select is((select frame from public.todo_frames where todo_id = 'af050000-0000-0000-0000-000000000021'), 'dashed', 'the member personal frame is back in use');

-- A note made on the board starts with its frame for everyone when styling is shared, and only for its maker when it is not.
select pg_temp.act('af050000-0000-0000-0000-000000000001');
select public.set_board_sharing('af050000-0000-0000-0000-000000000011', null, true);
select pg_temp.act('af050000-0000-0000-0000-000000000002');
select public.create_board_card('af050000-0000-0000-0000-000000000011', 'Made here', '', null, 'yellow', 'plain', 'note', 'stars');
select is((select shared_frame from public.board_cards where todo_id = (select id from public.todos where title = 'Made here' and owner_id::text like 'af050000-%')), 'stars', 'a new note keeps its frame for everyone');
select pg_temp.act('af050000-0000-0000-0000-000000000001');
select public.set_board_sharing('af050000-0000-0000-0000-000000000011', null, false);
select pg_temp.act('af050000-0000-0000-0000-000000000002');
select public.create_board_card('af050000-0000-0000-0000-000000000011', 'Made again', '', null, 'yellow', 'plain', 'note', 'stars');
select is((select shared_frame from public.board_cards where todo_id = (select id from public.todos where title = 'Made again' and owner_id::text like 'af050000-%')), null, 'without shared styling the frame stays its maker''s');

-- Pinning for everyone is on the card's activity, once per change.
select pg_temp.act('af050000-0000-0000-0000-000000000001');
select public.set_board_sharing('af050000-0000-0000-0000-000000000011', true, null);
reset role;
create temp table before_pin as select coalesce(max(id), 0) as id from public.todo_activity;
grant select on before_pin to authenticated;
select pg_temp.act('af050000-0000-0000-0000-000000000002');
select public.set_shared_pin('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000022', true);
select public.set_shared_pin('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000022', true);
select public.set_shared_pin('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000022', false);
reset role;
select is((select string_agg(kind, ',' order by id) from public.todo_activity where todo_id = 'af050000-0000-0000-0000-000000000022' and kind in ('pinned', 'unpinned') and id > (select id from before_pin)), 'pinned,unpinned', 'pinning and unpinning are each logged once');

select * from finish();
rollback;
