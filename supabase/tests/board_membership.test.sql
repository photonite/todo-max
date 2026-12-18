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
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email, email_confirmed_at) values
  ('af040000-0000-0000-0000-000000000001', 'board-owner@example.test', now()),
  ('af040000-0000-0000-0000-000000000002', 'board-member@example.test', now()),
  ('af040000-0000-0000-0000-000000000003', 'board-other@example.test', now()),
  ('af040000-0000-0000-0000-000000000004', 'board-invitee@example.test', now());
insert into public.boards (id, user_id, name, color, position) values
  ('af040000-0000-0000-0000-000000000011', 'af040000-0000-0000-0000-000000000001', 'Shared board', 'blue', 1);
insert into public.todos (id, owner_id, title) values
  ('af040000-0000-0000-0000-000000000021', 'af040000-0000-0000-0000-000000000002', 'Personal todo'),
  ('af040000-0000-0000-0000-000000000022', 'af040000-0000-0000-0000-000000000001', 'Existing card');
insert into public.todo_boards (user_id, todo_id, board_id) values
  ('af040000-0000-0000-0000-000000000001', 'af040000-0000-0000-0000-000000000022', 'af040000-0000-0000-0000-000000000011');

select pg_temp.act('af040000-0000-0000-0000-000000000002');
select is_empty($$select id from public.get_shared_boards() where id = 'af040000-0000-0000-0000-000000000011'$$, 'a private board is not visible');
select throws_ok($$select public.share_board('af040000-0000-0000-0000-000000000011')$$, '42501', null, 'an outsider cannot share a board');
select throws_ok($$select public.replace_board_link('af040000-0000-0000-0000-000000000011', pg_temp.h('board-link'))$$, '42501', null, 'an outsider cannot create links');
select pg_temp.act('af040000-0000-0000-0000-000000000001');
select throws_ok($$select public.replace_board_link('af040000-0000-0000-0000-000000000011', pg_temp.h('board-link'))$$, '23514', null, 'a private board cannot be invited to before sharing');
select lives_ok($$select public.share_board('af040000-0000-0000-0000-000000000011')$$, 'the owner shares the board');
select is((select count(*)::int from public.board_cards where board_id = 'af040000-0000-0000-0000-000000000011' and todo_id = 'af040000-0000-0000-0000-000000000022'), 1, 'sharing copies existing placements into the common collection');
select is((select count(*)::int from public.todo_boards where board_id = 'af040000-0000-0000-0000-000000000011' and todo_id = 'af040000-0000-0000-0000-000000000022'), 1, 'sharing preserves the personal placement');
select lives_ok($$select public.share_board('af040000-0000-0000-0000-000000000011')$$, 'sharing again leaves the common collection unchanged');
select throws_ok($$select public.invite_to_board('af040000-0000-0000-0000-000000000011', 'bad', pg_temp.h('invalid'))$$, '23514', null, 'invalid email is rejected');
select lives_ok($$select public.replace_board_link('af040000-0000-0000-0000-000000000011', pg_temp.h('board-link'))$$, 'the owner creates a link');
select throws_ok($$select token_hash from public.board_links$$, '42501', null, 'link hashes are not readable');
select is(public.accept_board_share('board-link'), false, 'the owner cannot join as a member');
select pg_temp.act('af040000-0000-0000-0000-000000000002');
select is(public.get_board_share_preview('board-link') ->> 'state', 'available', 'an eligible link preview is available');
select is(public.get_board_share_preview('board-link') ->> 'board_name', 'Shared board', 'a signed-in person who may join is told which board it is');
select is(public.get_board_share_preview('board-link') ->> 'board_color', 'blue', 'and its color');
select is(public.get_board_share_preview('board-link') ->> 'board_surface', 'dots', 'and how it looks: its surface');
select is(public.get_board_share_preview('board-link') ->> 'board_tint', 'natural', 'and its tint');
select is(public.get_board_share_preview('board-link') ->> 'owner_name', 'Someone', 'and whose it is, by the name on their profile');
select is((select count(*)::int from jsonb_object_keys(public.get_board_share_preview('board-link'))), 7, 'and nothing else about the board');
select is(public.accept_board_share('board-link'), true, 'a signed-in user joins by link');
select is((select count(*)::int from public.get_shared_boards() where id = 'af040000-0000-0000-0000-000000000011'), 1, 'a member can see the shared board');
select is_empty($$select sort, position from public.boards where id = 'af040000-0000-0000-0000-000000000011'$$, 'a member cannot read the owner personal sort or board position');
select throws_ok($$insert into public.todo_boards (todo_id, board_id) values ('af040000-0000-0000-0000-000000000021', 'af040000-0000-0000-0000-000000000011')$$, '42501', null, 'a shared board cannot be used as a personal placement');
select throws_ok($$select public.invite_to_board('af040000-0000-0000-0000-000000000011', 'board-invitee@example.test', pg_temp.h('invite1'))$$, '42501', null, 'a regular member cannot invite');
select throws_ok($$select public.update_shared_board('af040000-0000-0000-0000-000000000011', p_name => 'Denied')$$, '42501', null, 'a regular member cannot change board settings');
select throws_ok($$select public.delete_shared_board('af040000-0000-0000-0000-000000000011')$$, '42501', null, 'a regular member cannot delete the board');
select pg_temp.act('af040000-0000-0000-0000-000000000003');
select is(public.accept_board_share('board-link'), true, 'another person can use the same link');
select pg_temp.act('af040000-0000-0000-0000-000000000001');
select lives_ok($$select public.set_board_member_role('af040000-0000-0000-0000-000000000011', 'af040000-0000-0000-0000-000000000002', 'admin')$$, 'the owner promotes a member');
select throws_ok($$select public.set_board_member_role('af040000-0000-0000-0000-000000000011', 'af040000-0000-0000-0000-000000000001', 'member')$$, '42501', null, 'the owner role cannot be changed');
select pg_temp.act('af040000-0000-0000-0000-000000000002');
select lives_ok($$select public.update_shared_board('af040000-0000-0000-0000-000000000011', p_name => 'Updated shared board')$$, 'an admin can change board settings');
select is((select name from public.get_shared_boards() where id = 'af040000-0000-0000-0000-000000000011'), 'Updated shared board', 'members see updated settings');
select lives_ok($$select public.set_board_member_role('af040000-0000-0000-0000-000000000011', 'af040000-0000-0000-0000-000000000003', 'admin')$$, 'an admin promotes another member');
select is(public.invite_to_board('af040000-0000-0000-0000-000000000011', 'board-invitee@example.test', pg_temp.h('invite1')) ->> 'status', 'created', 'an admin creates an email invitation');
select is(public.invite_to_board('af040000-0000-0000-0000-000000000011', 'BOARD-INVITEE@example.test', pg_temp.h('invite2')) ->> 'status', 'exists', 'pending invitations are not duplicated');
select throws_ok($$select token_hash from public.board_invites$$, '42501', null, 'invitation hashes are not readable');
select is(public.claim_board_invite_email((select id from public.board_invites where invited_email = 'board-invitee@example.test')) ->> 'email', 'board-invitee@example.test', 'the email claim returns only the invited address');
select is(public.claim_board_invite_email((select id from public.board_invites where invited_email = 'board-invitee@example.test')) ->> 'status', 'refused', 'an invitation email cannot be claimed twice');
select pg_temp.act('af040000-0000-0000-0000-000000000003');
select is(public.get_board_share_preview('invite1') ->> 'state', 'member', 'an existing member can open an invitation without seeing its address');
select set_config('request.jwt.claims', '{}', true);
select set_config('role', 'anon', true);
select is(public.get_board_share_preview('invite1'), '{"state":"signed_out"}'::jsonb, 'a signed-out visitor is told nothing about the board');
select pg_temp.act('af040000-0000-0000-0000-000000000003');
select is(public.accept_board_share('invite1'), false, 'an invitation cannot be accepted by a different account');
select pg_temp.act('af040000-0000-0000-0000-000000000004');
select is(public.get_board_share_preview('invite1') ->> 'board_name', 'Updated shared board', 'an eligible invited account is told which board it is, by its current name');

select is(public.accept_board_share('invite1'), true, 'the verified invited account can join');
select pg_temp.act('af040000-0000-0000-0000-000000000002');
select lives_ok($$select public.remove_board_member('af040000-0000-0000-0000-000000000011', 'af040000-0000-0000-0000-000000000004')$$, 'an admin can remove a member');
select pg_temp.act('af040000-0000-0000-0000-000000000004');
select is_empty($$select id from public.get_shared_boards() where id = 'af040000-0000-0000-0000-000000000011'$$, 'a removed member cannot see the board');
select is(public.accept_board_share('board-link'), false, 'a removed member cannot use the active link');
select is(public.accept_board_share('invite1'), false, 'a removed member cannot reuse their old invitation');
select pg_temp.act('af040000-0000-0000-0000-000000000002');
select is(public.invite_to_board('af040000-0000-0000-0000-000000000011', 'board-invitee@example.test', pg_temp.h('invite3')) ->> 'status', 'created', 'a removed member can be invited again');
select pg_temp.act('af040000-0000-0000-0000-000000000004');
select is((select count(*) from public.notifications where kind = 'board_invited' and user_id = auth.uid() and invite_id is not null), 1::bigint, 'an invited person with an account is told in the app');
select is((select count(*) from public.notifications where kind = 'board_invited' and user_id <> auth.uid()), 0::bigint, 'and nobody else is');
select is(public.accept_board_invite('af040000-0000-0000-0000-0000000000ff'), null, 'an unknown invitation cannot be accepted');
select pg_temp.act('af040000-0000-0000-0000-000000000003');
select is(public.accept_board_invite((select invite_id from public.notifications where kind = 'board_invited' and invite_id is not null limit 1)), null, 'another account cannot accept it');
select pg_temp.act('af040000-0000-0000-0000-000000000004');
select is(public.accept_board_invite((select invite_id from public.notifications where kind = 'board_invited' and invite_id is not null)), 'af040000-0000-0000-0000-000000000011'::uuid, 'the invited account joins from the notification');
select is((select count(*) from public.notifications where kind = 'board_invited' and invite_id is not null), 0::bigint, 'once settled, the notification has nothing left to accept');
select lives_ok($$select public.leave_board('af040000-0000-0000-0000-000000000011')$$, 'a member can leave');
select is(public.accept_board_share('board-link'), true, 'a member who left can rejoin through the link');
select pg_temp.act('af040000-0000-0000-0000-000000000001');
select cmp_ok((select count(*) from public.notifications where kind = 'board_joined' and board_id = 'af040000-0000-0000-0000-000000000011'), '>=', 4::bigint, 'the owner is told about every join, a rejoin included');
select is((select count(*) from public.notifications where kind = 'board_left' and board_id = 'af040000-0000-0000-0000-000000000011' and todo_title = 'Updated shared board'), 1::bigint, 'the owner is told when a member leaves, under the board name');
select is((select count(*) from public.notifications where kind = 'board_joined' and board_id = 'af040000-0000-0000-0000-000000000011' and user_id <> 'af040000-0000-0000-0000-000000000001'), 0::bigint, 'only the owner is told');
select lives_ok($$select public.turn_off_board_link('af040000-0000-0000-0000-000000000011')$$, 'the owner can turn the link off');
select pg_temp.act('af040000-0000-0000-0000-000000000004');
select is(public.accept_board_share('board-link'), false, 'a disabled link cannot be used');
select pg_temp.act('af040000-0000-0000-0000-000000000002');
select lives_ok($$select public.delete_shared_board('af040000-0000-0000-0000-000000000011')$$, 'an admin can delete a shared board');
select pg_temp.act('af040000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.todos where id = 'af040000-0000-0000-0000-000000000022'), 1, 'deleting a shared board does not delete its cards');

select * from finish();
rollback;
