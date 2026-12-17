begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

create function pg_temp.act_as(p text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-0000000000' || p, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end; $$;
create function pg_temp.act_system() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'none', true);
end; $$;
-- A fresh todo owned by user e1 with an invite; returns the invite id. With no address,
-- the invite has already been accepted.
create function pg_temp.share(p_mode text, p_email text) returns uuid language plpgsql security definer as $$
declare t uuid; s uuid;
begin
  insert into public.todos (owner_id, title) values ('00000000-0000-0000-0000-0000000000e1', 'x') returning id into t;
  insert into public.todo_invites (todo_id, invited_email, token_hash, accepted_at)
    values (t, coalesce(p_email, 'used@invite.test'), encode(sha256(convert_to(t::text, 'UTF8')), 'hex'),
            case when p_mode = 'accepted' then now() end) returning id into s;
  return s;
end; $$;
create function pg_temp.claim(s uuid) returns text language sql as
  $$ select public.claim_invite_email(s) ->> 'status' $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', 'alice@invite.test', now(), '{"full_name":"Alice"}'),
  ('00000000-0000-0000-0000-0000000000e2', 'bob@invite.test',   now(), '{"full_name":"Bob"}');
create temp table ids as select
  pg_temp.share('invite', 'sam@invite.test') as invite,
  pg_temp.share('accepted', null) as accepted,
  pg_temp.share('invite', 'gone@invite.test') as revoked,
  pg_temp.share('invite', 'other@invite.test') as other;
grant select on ids to anon, authenticated;
update public.todo_invites set revoked_at = now() where id = (select revoked from ids);

select pg_temp.act_as('e2');
select is(pg_temp.claim((select invite from ids)), 'refused', 'a non-owner is refused');
select pg_temp.act_as('e1');
select is(pg_temp.claim((select accepted from ids)), 'refused', 'an accepted invite is refused');
select is(pg_temp.claim((select revoked from ids)), 'refused', 'a revoked share is refused');
select is(pg_temp.claim(gen_random_uuid()), 'refused', 'an unknown share is refused');
select is(public.claim_invite_email((select invite from ids)) - 'title' - 'assigned',
  '{"status":"send","email":"sam@invite.test","sender":"Alice"}'::jsonb, 'the owner gets the stored address and their own name');
select is(pg_temp.claim((select invite from ids)), 'refused', 'a second request for the same share is refused');
select throws_ok('select * from public.invite_email_attempts', '42501', null, 'users cannot read attempts');
select throws_ok('delete from public.invite_email_attempts', '42501', null, 'users cannot reset attempts');
select set_config('role', 'anon', true);
select throws_ok('select public.claim_invite_email(gen_random_uuid())', '42501', null, 'anon cannot claim');

select pg_temp.act_system();
insert into public.invite_email_attempts (user_id) select '00000000-0000-0000-0000-0000000000e1' from generate_series(1, 18);
select pg_temp.act_as('e1');
select is(pg_temp.claim(pg_temp.share('invite', 'n20@invite.test')), 'send', 'the 20th attempt is allowed');
select is(pg_temp.claim(pg_temp.share('invite', 'n21@invite.test')), 'limited', 'the 21st is not');
select pg_temp.act_system();
delete from public.todos where owner_id = '00000000-0000-0000-0000-0000000000e1';
select pg_temp.act_as('e1');
select is(pg_temp.claim(pg_temp.share('invite', 'after@invite.test')), 'limited', 'deleting todos does not reset the count');
select pg_temp.act_system();
update public.invite_email_attempts set created_at = now() - interval '25 hours'
  where id = (select min(id) from public.invite_email_attempts where user_id = '00000000-0000-0000-0000-0000000000e1');
select pg_temp.act_as('e1');
select is(pg_temp.claim(pg_temp.share('invite', 'window@invite.test')), 'send', 'an attempt older than 24 hours no longer counts');

-- The limit reached partway through several addresses
select pg_temp.act_system();
delete from public.invite_email_attempts where user_id = '00000000-0000-0000-0000-0000000000e1';
insert into public.invite_email_attempts (user_id) select '00000000-0000-0000-0000-0000000000e1' from generate_series(1, 19);
select pg_temp.act_as('e1');
select is(pg_temp.claim(pg_temp.share('invite', 'one@invite.test')), 'send', 'three addresses with one email left: the first is sent');
select is(pg_temp.claim(pg_temp.share('invite', 'two@invite.test')), 'limited', 'the second is over the limit');
select is(pg_temp.claim(pg_temp.share('invite', 'three@invite.test')), 'limited', 'so is the third');

-- Remembered addresses
select pg_temp.act_system();
delete from public.invite_contacts;
select pg_temp.share('invite', 'sam.smith@gmail.com');
select pg_temp.share('invite', 'samsmith@gmail.com');
select pg_temp.share('invite', 'Sara@work.test');
select pg_temp.act_as('e1');
select results_eq('select email from public.invite_contacts order by last_invited_at desc',
  $$ values ('Sara@work.test'), ('samsmith@gmail.com') $$, 'Gmail variants appear once, as last typed, newest first');
select pg_temp.act_system();
delete from public.todos where owner_id = '00000000-0000-0000-0000-0000000000e1';
select pg_temp.act_as('e1');
select is((select count(*)::int from public.invite_contacts), 2, 'addresses survive todo deletion');

select pg_temp.act_as('e2');
select is_empty('select * from public.invite_contacts', 'another user reads nothing');
select is_empty('delete from public.invite_contacts returning 1', 'another user deletes nothing');
select throws_ok($$ insert into public.invite_contacts values ('00000000-0000-0000-0000-0000000000e2', 'x', 'x', now()) $$, '42501', null, 'users cannot insert directly');
select set_config('role', 'anon', true);
select throws_ok('select * from public.invite_contacts', '42501', null, 'anon cannot read');

select pg_temp.act_as('e1');
select isnt_empty($$ delete from public.invite_contacts where canonical = 'sara@work.test' returning 1 $$, 'the owner removes a suggestion');
select is((select count(*)::int from public.invite_contacts where canonical = 'sara@work.test'), 0, 'it is gone');
select pg_temp.share('invite', 'sara@work.test');
select is((select email from public.invite_contacts where canonical = 'sara@work.test'), 'sara@work.test', 'inviting again brings it back');

-- Backfill
select pg_temp.act_system();
select pg_temp.share('invite', 'old@work.test');
delete from public.invite_contacts;
select private.backfill_invite_contacts();
select is((select string_agg(email, ',' order by email) from public.invite_contacts where owner_id = '00000000-0000-0000-0000-0000000000e1'),
  'old@work.test,sara@work.test', 'backfill recreates addresses from existing invites');
select lives_ok('select private.backfill_invite_contacts()', 'backfill can run twice');

select * from finish();
rollback;
