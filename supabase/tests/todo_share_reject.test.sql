begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

create function pg_temp.act_as(p text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-0000000000' || p, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end; $$;
create function pg_temp.act_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
end; $$;
create function pg_temp.hash(t text) returns text language sql as
  $$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', 'alice@reject.test', now(), '{"full_name":"Alice"}'),
  ('00000000-0000-0000-0000-0000000000e2', 'sam@reject.test',   now(), '{}'),
  ('00000000-0000-0000-0000-0000000000e3', 'carl@reject.test',  now(), '{}');
insert into public.todos (id, owner_id, title, description, due_date) values
  ('40000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000e1', 'flights', 'window seat', '2026-12-20'),
  ('40000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000e1', 'hotel', 'two nights', null);
insert into public.todo_shares (todo_id, mode, token_hash, invited_email) values
  ('40000000-0000-0000-0000-000000000001', 'link', pg_temp.hash('r-link'), null),
  ('40000000-0000-0000-0000-000000000002', 'invite', pg_temp.hash('r-invite'), 'sam@reject.test');

select pg_temp.act_anon();
select is(public.get_share_preview('r-link'), '{"state":"available","title":"flights","sender":"Alice"}'::jsonb, 'signed out: no description or due date');
select throws_ok($$select public.reject_share('r-link')$$, '42501', null, 'signed out cannot reject');

select pg_temp.act_as('e2');
select is(public.get_share_preview('r-link'), '{"state":"available","title":"flights","sender":"Alice","description":"window seat","due_date":"2026-12-20"}'::jsonb, 'signed in: description and due date');
select is(public.get_share_preview('r-invite') ->> 'description', 'two nights', 'invited account sees the description');
select pg_temp.act_as('e3');
select is(public.get_share_preview('r-invite') ->> 'description', null, 'wrong account sees no description');
select is(public.reject_share('r-invite'), false, 'wrong account cannot reject an invite');
select pg_temp.act_as('e1');
select is(public.reject_share('r-link'), false, 'owner cannot reject their own share');
select is((select count(*)::int from public.todo_shares where declined_at is not null), 0, 'ineligible attempts changed nothing');

-- link: declined for one person only
select pg_temp.act_as('e2');
select is(public.reject_share('r-link'), true, 'a user rejects a link');
select is(public.get_share_preview('r-link'), '{"state":"declined"}'::jsonb, 'they now see it as declined');
select is(public.accept_share('r-link'), false, 'and cannot accept it');
select throws_ok('select * from private.share_declines', '42501', null, 'link rejections are not readable');
select pg_temp.act_as('e3');
select is(public.get_share_preview('r-link') ->> 'state', 'available', 'the link is still open to someone else');
select is(public.accept_share('r-link'), true, 'who can accept it');

-- invite: declined, visible to the owner
select pg_temp.act_as('e2');
select is(public.reject_share('r-invite'), true, 'the invited user rejects');
select is(public.accept_share('r-invite'), false, 'and cannot accept afterwards');
select pg_temp.act_anon();
select is(public.get_share_preview('r-invite'), '{"state":"invite_signed_out"}'::jsonb, 'signed out learns nothing about the rejection');
select pg_temp.act_as('e1');
select isnt((select declined_at from public.todo_shares where mode = 'invite' and todo_id = '40000000-0000-0000-0000-000000000002'), null, 'owner can see the invite was declined');
select is((select status from public.todos where id = '40000000-0000-0000-0000-000000000002'), 'open', 'rejecting does not change the status');

select * from finish();
rollback;
