begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- f1 owner Alice, f2 Sam, f3 Mia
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
create function pg_temp.h(t text) returns text language sql as
  $$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
create function pg_temp.t() returns uuid language sql as
  $$ select '50000000-0000-0000-0000-000000000001'::uuid $$;
-- Everything recorded since the last call, as "addressee kind [+email]", sorted by addressee.
create temp table seen (id bigint);
insert into seen values (0);
create function pg_temp.fresh() returns text language plpgsql security definer as $$
declare r text; m bigint;
begin
  select coalesce(string_agg(
           case right(n.user_id::text, 2) when 'f1' then 'alice' when 'f2' then 'sam' when 'f3' then 'mia' end
           || ' ' || n.kind || case when n.email_due_at is null then '' else ' +email' end, ', ' order by n.user_id), 'nothing'),
         max(n.id) into r, m
  -- Only this test's people: other data may be in the database.
  from public.notifications n where n.id > (select id from seen)
    and n.user_id in ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000f3');
  if m is not null then update seen set id = m; end if;
  return r;
end; $$;
create function pg_temp.status(who text, s text) returns void language plpgsql as $$
begin perform pg_temp.act_as(who); perform public.set_todo_status('50000000-0000-0000-0000-000000000001', s); end $$;
grant execute on all functions in schema pg_temp to anon, authenticated, service_role;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000f1', 'alice@notify.test', now(), '{"full_name":"Alice"}'),
  ('00000000-0000-0000-0000-0000000000f2', 'sam@notify.test',   now(), '{"full_name":"Sam"}'),
  ('00000000-0000-0000-0000-0000000000f3', 'mia@notify.test',   now(), '{"full_name":"Mia"}');
insert into public.todos (id, owner_id, title, description) values
  (pg_temp.t(), '00000000-0000-0000-0000-0000000000f1', 'flights', 'window'),
  ('50000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000f1', 'private', null);

select pg_temp.act_as('f1');
select public.replace_todo_link(pg_temp.t(), pg_temp.h('link'));

-- Joining
select pg_temp.act_as('f2');
select public.accept_share('link');
select is(pg_temp.fresh(), 'alice accepted', 'first join notifies the owner');
select pg_temp.act_as('f3');
select public.accept_share('link');
select is(pg_temp.fresh(), 'alice accepted, sam accepted', 'second join notifies the owner and the existing member');
select public.accept_share('link');
select is(pg_temp.fresh(), 'nothing', 'joining again notifies nobody');

-- Activity
select pg_temp.status('f2', 'in_progress');
select is(pg_temp.fresh(), 'alice started, mia started', 'a member starts');
select pg_temp.status('f2', 'done');
select is(pg_temp.fresh(), 'alice done_by_recipient +email, mia done_by_recipient', 'a member finishes: email for the owner only');
select pg_temp.status('f3', 'accepted');
select is(pg_temp.fresh(), 'alice reopened_by_recipient, sam reopened_by_recipient', 'a member reopens: no email');
select pg_temp.status('f1', 'done');
select is(pg_temp.fresh(), 'sam done_by_owner, mia done_by_owner', 'the owner finishes: no email');
select pg_temp.status('f1', 'accepted');
select is(pg_temp.fresh(), 'sam reopened_by_owner +email, mia reopened_by_owner +email', 'the owner reopens: email for each member');
update public.todos set status = 'done' where id = pg_temp.t();
select is(pg_temp.fresh(), 'sam done_by_owner, mia done_by_owner', 'a direct update by the owner notifies too');

-- Silent things
update public.todos set title = 'flights to Rome', description = 'aisle' where id = pg_temp.t();
select is(pg_temp.fresh(), 'nothing', 'title and description edits notify nobody');
update public.todos set status = 'done' where id = '50000000-0000-0000-0000-000000000002';
delete from public.todos where id = '50000000-0000-0000-0000-000000000002';
select is(pg_temp.fresh(), 'nothing', 'an unshared todo notifies nobody');

-- Privacy and grants
select pg_temp.act_as('f2');
select is((select count(*)::int from public.notifications where user_id <> auth.uid()), 0, 'Sam reads only their own');
select ok((select count(*) from public.notifications) > 0, 'Sam reads their own');
select is_empty($$update public.notifications set read_at = now() where user_id = '00000000-0000-0000-0000-0000000000f1' returning id$$, 'Sam cannot mark Alice''s read');
select throws_ok($$insert into public.notifications (user_id, kind, actor_name, todo_title) values ('00000000-0000-0000-0000-0000000000f1', 'accepted', 'x', 'x')$$, '42501', null, 'cannot forge');
select throws_ok($$delete from public.notifications$$, '42501', null, 'cannot delete');
select throws_ok($$update public.notifications set todo_title = 'x'$$, '42501', null, 'cannot edit content');
select lives_ok($$update public.notifications set read_at = now() where kind = 'done_by_owner'$$, 'can mark own read');
select throws_ok('select * from public.claim_due_emails()', '42501', null, 'authenticated cannot claim emails');
select throws_ok('select public.mark_email_sent(1)', '42501', null, 'authenticated cannot mark sent');
select set_config('role', 'anon', true);
select throws_ok('select * from public.notifications', '42501', null, 'anon cannot read');
select throws_ok('select * from public.claim_due_emails()', '42501', null, 'anon cannot claim emails');

-- Emails
select pg_temp.act_system();
select is(
  (select count(*)::int from public.notifications where email_due_at is not null and email_due_at <> created_at + interval '30 seconds'
     and user_id::text like '00000000-0000-0000-0000-0000000000f%'),
  0, 'emails are due 30 seconds after the event');
update public.todos set status = 'accepted' where id = pg_temp.t();
delete from public.notifications;
create function pg_temp.due() returns void language sql as
  $$ update public.notifications set email_due_at = now() - interval '1 second'
     where email_due_at is not null and email_sent_at is null and email_dropped_at is null $$;
create function pg_temp.claim() returns text language plpgsql as $$
declare r text;
begin
  perform pg_temp.act_system();
  perform pg_temp.due();
  select coalesce(string_agg(kind || ' -> ' || email, ', ' order by email), 'nothing') into r from public.claim_due_emails();
  return r;
end $$;
create function pg_temp.reset() returns void language plpgsql as $$
begin perform pg_temp.act_system(); delete from public.notifications; end $$;

select pg_temp.status('f2', 'done');
select pg_temp.act_system();
select is((select count(*)::int from public.claim_due_emails()), 0, 'not due yet');
select is(pg_temp.claim(), 'done_by_recipient -> alice@notify.test', 'due, still done, unread');
select pg_temp.due();
select is((select todo_id from public.claim_due_emails()), pg_temp.t(), 'a claimed email carries the id of its todo');
select public.mark_email_failed(id) from public.notifications where email_due_at is not null;
select is(pg_temp.claim(), 'done_by_recipient -> alice@notify.test', 'a failed email is retried');
select public.mark_email_sent(id) from public.notifications where email_due_at is not null;
select is(pg_temp.claim(), 'nothing', 'a sent email is not sent again');

select pg_temp.reset();
select pg_temp.status('f1', 'accepted');
select is(pg_temp.claim(), 'reopened_by_owner -> mia@notify.test, reopened_by_owner -> sam@notify.test', 'owner reopen emails each member');

select pg_temp.reset();
select pg_temp.status('f2', 'done');
select pg_temp.status('f3', 'accepted');
select is(pg_temp.claim(), 'nothing', 'done then undone by someone else: no email');

select pg_temp.reset();
select pg_temp.status('f2', 'done');
select pg_temp.status('f3', 'accepted');
select pg_temp.status('f3', 'done');
select is(pg_temp.claim(), 'done_by_recipient -> alice@notify.test', 'flapping: one email');
select is((select count(*)::int from public.notifications where email_dropped_at is not null), 1, 'flapping: the earlier one is dropped');

select pg_temp.reset();
select pg_temp.status('f1', 'accepted');
select pg_temp.status('f2', 'done');
select is(pg_temp.claim(), 'done_by_recipient -> alice@notify.test', 'reopened then finished: no reopened email');

select pg_temp.reset();
select pg_temp.status('f1', 'accepted');
select pg_temp.status('f2', 'done');
select pg_temp.act_system();
update public.notifications set read_at = now();
select is(pg_temp.claim(), 'nothing', 'already read: no email');

-- An unrelated later event must not cancel it
select pg_temp.status('f1', 'accepted');
select pg_temp.reset();
select pg_temp.status('f2', 'done');
select pg_temp.act_as('f3');
select public.leave_todo(pg_temp.t());
select is(pg_temp.claim(), 'done_by_recipient -> alice@notify.test', 'a later, unrelated notification does not cancel the done email');

-- Leaving
select pg_temp.act_system();
select fresh from pg_temp.fresh();
select pg_temp.act_as('f3');
select public.accept_share('link');
select pg_temp.act_system();
select fresh from pg_temp.fresh();
select pg_temp.act_as('f3');
select public.leave_todo(pg_temp.t());
select is(pg_temp.fresh(), 'alice left', 'leaving notifies the owner only');

-- Addressee loses access before the email is due
select pg_temp.act_as('f1');
select public.set_todo_status(pg_temp.t(), 'accepted');
select pg_temp.reset();
select pg_temp.status('f1', 'done');
select pg_temp.status('f1', 'accepted');
select pg_temp.act_as('f1');
select public.remove_member(pg_temp.t(), '00000000-0000-0000-0000-0000000000f2');
select is(pg_temp.claim(), 'nothing', 'removed before the email is due: no email');

-- Removal
select pg_temp.act_as('f1');
select public.invite_to_todo(pg_temp.t(), 'sam@notify.test', pg_temp.h('back'));
select pg_temp.act_as('f2');
select public.accept_share('back');
select pg_temp.act_as('f3');
select public.accept_share('link');
select pg_temp.act_system();
select fresh from pg_temp.fresh();
select pg_temp.act_as('f1');
select public.remove_member(pg_temp.t(), '00000000-0000-0000-0000-0000000000f2');
select is(pg_temp.fresh(), 'sam revoked', 'removal notifies only the removed person');

-- Invites
select public.invite_to_todo(pg_temp.t(), 'sam@notify.test', pg_temp.h('again'));
select public.withdraw_invite((select id from public.todo_invites where invited_email = 'sam@notify.test' and accepted_at is null and revoked_at is null));
select is(pg_temp.fresh(), 'sam todo_invited', 'inviting someone with an account tells them, and withdrawing tells nobody more');
select public.invite_to_todo(pg_temp.t(), 'sam@notify.test', pg_temp.h('no'));
select pg_temp.act_as('f2');
select public.reject_share('no');
select is(pg_temp.fresh(), 'alice invite_declined +email, sam todo_invited', 'a declined invite notifies the owner, with email (and the new invite told the invitee)');
select public.reject_share('no');
select is(pg_temp.fresh(), 'nothing', 'declining again does not notify again');
select is(pg_temp.claim(), 'invite_declined -> alice@notify.test', 'the declined email is sent');
select pg_temp.act_as('f1');
select public.replace_todo_link(pg_temp.t(), pg_temp.h('link2'));
select pg_temp.act_as('f2');
select public.reject_share('link2');
select is(pg_temp.fresh(), 'nothing', 'rejecting a link notifies nobody');

-- Retry limit
select pg_temp.reset();
insert into public.notifications (user_id, kind, todo_id, actor_name, todo_title, email_due_at, email_attempts)
  values ('00000000-0000-0000-0000-0000000000f1', 'invite_declined', pg_temp.t(), 'Sam', 'flights', now(), 5);
select is(pg_temp.claim(), 'nothing', 'an email that failed five times is not retried');

-- Deletion
select pg_temp.act_system();
select fresh from pg_temp.fresh();
select pg_temp.act_as('f1');
delete from public.todos where id = pg_temp.t();
select is(pg_temp.fresh(), 'mia deleted', 'deleting notifies every current member');

select * from finish();
rollback;
