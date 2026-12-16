begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000d0', 'owner@emailmatch.test', now());
insert into public.todos (id, owner_id, title) values
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000d0', 'invite target');

-- Invites `invited`, signs in as a user whose address is `actual`, and reports
-- whether the preview shows the invite and whether accepting succeeds.
create function pg_temp.try_invite(invited text, actual text) returns text language plpgsql as $$
declare
  uid uuid := gen_random_uuid();
  preview text;
  accepted boolean;
begin
  delete from public.todo_shares where todo_id = '30000000-0000-0000-0000-000000000001';
  insert into auth.users (id, email, email_confirmed_at) values (uid, actual, now());
  insert into public.todo_shares (todo_id, mode, token_hash, invited_email) values
    ('30000000-0000-0000-0000-000000000001', 'invite', encode(sha256('tok'), 'hex'), invited);
  perform set_config('request.jwt.claims', json_build_object('sub', uid)::text, true);
  preview := public.get_share_preview('tok') ->> 'state';
  accepted := public.accept_share('tok');
  perform set_config('request.jwt.claims', '', true);
  delete from auth.users where id = uid;
  return preview || ' / ' || case when accepted then 'accepted' else 'refused' end;
end; $$;

select is(pg_temp.try_invite('first.last@gmail.com', 'firstlast@gmail.com'), 'available / accepted', 'dots in the invite, none in the account');
select is(pg_temp.try_invite('firstlast@gmail.com', 'first.last@gmail.com'), 'available / accepted', 'dots in the account, none in the invite');
select is(pg_temp.try_invite('f.irst.last@gmail.com', 'first.la.st@gmail.com'), 'available / accepted', 'dots in different places');
select is(pg_temp.try_invite('First.Last@Gmail.com', 'firstlast@gmail.com'), 'available / accepted', 'dots and case together');
select is(pg_temp.try_invite('firstlast@googlemail.com', 'first.last@gmail.com'), 'available / accepted', 'googlemail.com is gmail.com');
select is(pg_temp.try_invite('firstlast@gmail.com', 'someoneelse@gmail.com'), 'invite_wrong_account / refused', 'a different gmail account');
select is(pg_temp.try_invite('first.last@work.test', 'firstlast@work.test'), 'invite_wrong_account / refused', 'dots matter on other domains');
select is(pg_temp.try_invite('firstlast@gmail.com', 'firstlast@work.test'), 'invite_wrong_account / refused', 'same name, different domain');
select is(pg_temp.try_invite('firstlast@gmail.com', 'firstlast@gmail.com.evil.test'), 'invite_wrong_account / refused', 'lookalike domain');
select is(pg_temp.try_invite('first.last@work.test', 'First.Last@work.test'), 'available / accepted', 'other domains still ignore case');

select * from finish();
rollback;
