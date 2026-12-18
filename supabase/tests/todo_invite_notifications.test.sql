begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

insert into auth.users (id, email, email_confirmed_at) values
  ('af050000-0000-0000-0000-000000000001', 'todo-sender@example.test', now()),
  ('af050000-0000-0000-0000-000000000002', 'Todo-Invitee@example.test', now()),
  ('af050000-0000-0000-0000-000000000003', 'todo-other@example.test', now()),
  ('af050000-0000-0000-0000-000000000004', 'todo-unverified@example.test', null);
insert into public.todos (id, owner_id, title) values
  ('af050000-0000-0000-0000-000000000011', 'af050000-0000-0000-0000-000000000001', 'Plan the trip');

-- The sender invites by address; the claims say who is acting, as they do for the app.
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000001', 'role', 'authenticated')::text, true);
insert into public.todo_invites (id, todo_id, invited_email, token_hash) values
  ('af050000-0000-0000-0000-0000000000a1', 'af050000-0000-0000-0000-000000000011', 'todo-invitee@example.test', repeat('a', 64));

select is((select count(*) from public.notifications where kind = 'todo_invited' and user_id = 'af050000-0000-0000-0000-000000000002' and todo_invite_id = 'af050000-0000-0000-0000-0000000000a1' and todo_title = 'Plan the trip'), 1::bigint, 'an invited person with an account is told in the app, whatever the case of their address');
select is((select count(*) from public.notifications where todo_invite_id = 'af050000-0000-0000-0000-0000000000a1' and user_id <> 'af050000-0000-0000-0000-000000000002'), 0::bigint, 'and nobody else is');

select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000003', 'role', 'authenticated')::text, true);
select is(public.accept_todo_invite('af050000-0000-0000-0000-0000000000a1'), null, 'another account cannot accept it');
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000002', 'role', 'authenticated')::text, true);
select is(public.accept_todo_invite('af050000-0000-0000-0000-0000000000a1'), 'af050000-0000-0000-0000-000000000011'::uuid, 'the invited account accepts from the notification');
select is((select count(*) from public.todo_members where todo_id = 'af050000-0000-0000-0000-000000000011' and user_id = 'af050000-0000-0000-0000-000000000002' and ended_at is null), 1::bigint, 'and is on the todo');
select is((select count(*) from public.notifications where todo_invite_id = 'af050000-0000-0000-0000-0000000000a1'), 0::bigint, 'once settled, the notification has nothing left to accept');
select is(public.accept_todo_invite('af050000-0000-0000-0000-0000000000a1'), null, 'a settled invitation cannot be accepted again');

-- Declining from the notification: the notification goes, and so does the offer.
insert into public.todos (id, owner_id, title) values
  ('af050000-0000-0000-0000-000000000012', 'af050000-0000-0000-0000-000000000001', 'Pack the tent');
insert into public.boards (id, user_id, name, color, position) values
  ('af050000-0000-0000-0000-000000000031', 'af050000-0000-0000-0000-000000000001', 'Camping', 'green', 1);
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000001', 'role', 'authenticated')::text, true);
insert into public.todo_invites (id, todo_id, invited_email, token_hash) values
  ('af050000-0000-0000-0000-0000000000a2', 'af050000-0000-0000-0000-000000000012', 'todo-other@example.test', repeat('c', 64));
insert into public.board_invites (id, board_id, invited_email, token_hash) values
  ('af050000-0000-0000-0000-0000000000b1', 'af050000-0000-0000-0000-000000000031', 'todo-other@example.test', repeat('d', 64));
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000002', 'role', 'authenticated')::text, true);
select is(public.decline_todo_invite('af050000-0000-0000-0000-0000000000a2'), false, 'another account cannot decline it');
select is(public.decline_board_invite('af050000-0000-0000-0000-0000000000b1'), false, 'nor a board invitation');
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000003', 'role', 'authenticated')::text, true);
select is((select count(*) from public.notifications where user_id = 'af050000-0000-0000-0000-000000000003' and kind in ('todo_invited', 'board_invited')), 2::bigint, 'the invited person has both notifications');
select is(public.decline_todo_invite('af050000-0000-0000-0000-0000000000a2'), true, 'the invited account declines a todo');
select is(public.decline_board_invite('af050000-0000-0000-0000-0000000000b1'), true, 'and a board');
select is((select count(*) from public.notifications where user_id = 'af050000-0000-0000-0000-000000000003' and kind in ('todo_invited', 'board_invited')), 0::bigint, 'their notifications are gone');
select is(public.accept_todo_invite('af050000-0000-0000-0000-0000000000a2'), null, 'a declined todo invitation cannot be accepted');
select is(public.accept_board_invite('af050000-0000-0000-0000-0000000000b1'), null, 'nor a declined board invitation');
select is(public.decline_todo_invite('af050000-0000-0000-0000-0000000000a2'), false, 'nor declined twice');

insert into public.todo_invites (id, todo_id, invited_email, token_hash) values
  ('af050000-0000-0000-0000-0000000000a4', 'af050000-0000-0000-0000-000000000012', 'todo-unverified@example.test', repeat('e', 64));
insert into public.board_invites (id, board_id, invited_email, token_hash) values
  ('af050000-0000-0000-0000-0000000000b4', 'af050000-0000-0000-0000-000000000031', 'todo-unverified@example.test', repeat('f', 64));
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000004', 'role', 'authenticated')::text, true);
select is(public.accept_todo_invite('af050000-0000-0000-0000-0000000000a4'), null, 'an unverified address cannot accept a todo invitation');
select is(public.decline_todo_invite('af050000-0000-0000-0000-0000000000a4'), false, 'or decline it');
select is(public.accept_board_invite('af050000-0000-0000-0000-0000000000b4'), null, 'an unverified address cannot accept a board invitation');
select is(public.decline_board_invite('af050000-0000-0000-0000-0000000000b4'), false, 'or decline it');
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000003', 'role', 'authenticated')::text, true);

insert into public.todo_invites (id, todo_id, invited_email, token_hash) values
  ('af050000-0000-0000-0000-0000000000a3', 'af050000-0000-0000-0000-000000000012', 'todo-other@example.test', encode(sha256(convert_to('todo-reject', 'UTF8')), 'hex'));
select is(public.reject_share('todo-reject'), true, 'the invited account rejects by token');
select is(public.accept_todo_invite('af050000-0000-0000-0000-0000000000a3'), null, 'a token rejection blocks notification acceptance');
select is(public.accept_share('todo-reject'), false, 'a token rejection blocks token acceptance');

-- A board email invitation can also be declined from its token, but a reusable link is only left for now.
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000001', 'role', 'authenticated')::text, true);
insert into public.board_invites (id, board_id, invited_email, token_hash) values
  ('af050000-0000-0000-0000-0000000000b2', 'af050000-0000-0000-0000-000000000031', 'todo-other@example.test', encode(sha256(convert_to('board-email', 'UTF8')), 'hex'));
insert into public.board_links (board_id, token_hash) values
  ('af050000-0000-0000-0000-000000000031', encode(sha256(convert_to('board-link', 'UTF8')), 'hex'));
select ok(not has_function_privilege('anon', 'public.decline_board_share(text)', 'EXECUTE'), 'signed-out visitors cannot decline');
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000002', 'role', 'authenticated')::text, true);
select is(public.decline_board_share('board-email'), false, 'another account cannot decline the email invitation');
select is(public.decline_board_share('unknown'), false, 'an unknown link cannot be declined');
select is(public.decline_board_share('board-link'), true, 'a visitor can leave a reusable link without joining');
select is(public.get_board_share_preview('board-link') ->> 'state', 'available', 'the same visitor can still use the link');
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000003', 'role', 'authenticated')::text, true);
select is(public.decline_board_share('board-email'), true, 'the invited account declines by token');
select is(public.accept_board_share('board-email'), false, 'the declined email invitation cannot be accepted by token');
select is(public.get_board_share_preview('board-email') ->> 'state', 'unavailable', 'the declined email invitation is unavailable');
select is((select count(*) from public.notifications where user_id = 'af050000-0000-0000-0000-000000000003' and invite_id = 'af050000-0000-0000-0000-0000000000b2'), 0::bigint, 'declining by token removes the invitation notification');
select is(public.accept_board_share('board-link'), true, 'another person can still join using the reusable link');

update public.profiles set display_name = 'Mia', avatar_url = 'https://lh3.googleusercontent.com/test-photo' where id = 'af050000-0000-0000-0000-000000000003';
insert into auth.users (id, email, email_confirmed_at) values
  ('af050000-0000-0000-0000-000000000005', 'todo.race.ambiguous@gmail.com', now()),
  ('af050000-0000-0000-0000-000000000006', 'todoraceambiguous@googlemail.com', now());
insert into public.todo_invites (id, todo_id, invited_email, token_hash) values
  ('af050000-0000-0000-0000-0000000000a5', 'af050000-0000-0000-0000-000000000012', 'todoraceambiguous@gmail.com', repeat('9', 64));
insert into public.todo_members (todo_id, user_id) values
  ('af050000-0000-0000-0000-000000000012', 'af050000-0000-0000-0000-000000000002');
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000001', 'role', 'authenticated')::text, true);
set local role authenticated;
select is((select display_name from public.get_activity_invitees('af050000-0000-0000-0000-000000000012') where invite_id = 'af050000-0000-0000-0000-0000000000a2'), 'Mia', 'the owner sees the invited account name');
select is((select avatar_url from public.get_activity_invitees('af050000-0000-0000-0000-000000000012') where invite_id = 'af050000-0000-0000-0000-0000000000a2'), 'https://lh3.googleusercontent.com/test-photo', 'and its photo');
select is((select count(*) from public.get_activity_invitees('af050000-0000-0000-0000-000000000012') where invite_id = 'af050000-0000-0000-0000-0000000000a4'), 0::bigint, 'an unverified account is not identified');
select is((select count(*) from public.get_activity_invitees('af050000-0000-0000-0000-000000000012') where invite_id = 'af050000-0000-0000-0000-0000000000a5'), 0::bigint, 'ambiguous verified accounts are not identified');
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000002', 'role', 'authenticated')::text, true);
select is((select count(*) from public.get_activity_invitees('af050000-0000-0000-0000-000000000012')), 0::bigint, 'a todo member cannot learn invitees from activity');
select set_config('request.jwt.claims', json_build_object('sub', 'af050000-0000-0000-0000-000000000004', 'role', 'authenticated')::text, true);
select is((select count(*) from public.get_activity_invitees('af050000-0000-0000-0000-000000000012')), 0::bigint, 'an outsider cannot learn invitees from activity');
reset role;
select ok(not has_function_privilege('anon', 'public.get_activity_invitees(uuid)', 'EXECUTE'), 'signed-out visitors cannot query invitees');

select * from finish();
rollback;
