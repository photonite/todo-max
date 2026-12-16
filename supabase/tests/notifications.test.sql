begin;
create extension if not exists pgtap with schema extensions;
select plan(44);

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
create function pg_temp.hash(t text) returns text language sql as
  $$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;
-- Everything recorded since the last call, as "addressee kind email?" lines, read as superuser.
create temp table seen (id bigint);
insert into seen values (0);
create function pg_temp.fresh() returns text language plpgsql security definer as $$
declare r text; m bigint;
begin
  select coalesce(string_agg(
           case right(n.user_id::text, 2) when 'f1' then 'owner' when 'f2' then 'sam' else 'other' end
           || ' ' || n.kind || case when n.email_due_at is null then '' else ' +email' end, ', ' order by n.id), 'nothing'),
         max(n.id) into r, m
  from public.notifications n where n.id > (select id from seen);
  if m is not null then update seen set id = m; end if;
  return r;
end; $$;
grant execute on all functions in schema pg_temp to anon, authenticated, service_role;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000f1', 'alice@notify.test', now(), '{"full_name":"Alice"}'),
  ('00000000-0000-0000-0000-0000000000f2', 'sam@notify.test',   now(), '{"full_name":"Sam"}');
insert into public.todos (id, owner_id, title, description) values
  ('50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000f1', 'flights', 'window'),
  ('50000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000000f1', 'hotel', null),
  ('50000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000000f1', 'gift', null),
  ('50000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-0000000000f1', 'private', null),
  ('50000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-0000000000f1', 'bank', null);
insert into public.todo_shares (todo_id, mode, token_hash, invited_email) values
  ('50000000-0000-0000-0000-000000000001', 'link',   pg_temp.hash('n1'), null),
  ('50000000-0000-0000-0000-000000000002', 'invite', pg_temp.hash('n2'), 'sam@notify.test'),
  ('50000000-0000-0000-0000-000000000003', 'link',   pg_temp.hash('n3'), null),
  ('50000000-0000-0000-0000-000000000005', 'link',   pg_temp.hash('n5'), null);

-- 1.2 share events
select pg_temp.act_as('f2');
select is(public.reject_share('n3'), true);
select is(pg_temp.fresh(), 'nothing', 'a link rejection notifies nobody');
select public.reject_share('n2');
select is(pg_temp.fresh(), 'owner invite_declined +email', 'an invite rejection notifies the owner, with email');
select public.reject_share('n2');
select is(pg_temp.fresh(), 'nothing', 'rejecting again does not notify again');
select public.accept_share('n1');
select is(pg_temp.fresh(), 'owner accepted', 'accepting notifies the owner once, no email');
select pg_temp.act_as('f1');
select public.revoke_share('50000000-0000-0000-0000-000000000003');
select is(pg_temp.fresh(), 'nothing', 'revoking a share nobody accepted notifies nobody');

-- 1.3 status events
select pg_temp.act_as('f2');
select public.set_todo_status('50000000-0000-0000-0000-000000000001', 'in_progress');
select is(pg_temp.fresh(), 'owner started', 'start');
select public.set_todo_status('50000000-0000-0000-0000-000000000001', 'done');
select is(pg_temp.fresh(), 'owner done_by_recipient +email', 'done by recipient');
select public.set_todo_status('50000000-0000-0000-0000-000000000001', 'accepted');
select is(pg_temp.fresh(), 'owner reopened_by_recipient', 'reopened by recipient');
select pg_temp.act_as('f1');
select public.set_todo_status('50000000-0000-0000-0000-000000000001', 'done');
select is(pg_temp.fresh(), 'sam done_by_owner', 'done by owner through the function');
select public.set_todo_status('50000000-0000-0000-0000-000000000001', 'accepted');
select is(pg_temp.fresh(), 'sam reopened_by_owner +email', 'reopened by owner through the function');
update public.todos set status = 'done' where id = '50000000-0000-0000-0000-000000000001';
select is(pg_temp.fresh(), 'sam done_by_owner', 'done by owner through a direct update');
update public.todos set status = 'accepted' where id = '50000000-0000-0000-0000-000000000001';
select is(pg_temp.fresh(), 'sam reopened_by_owner +email', 'reopened by owner through a direct update');
update public.todos set status = 'done' where id = '50000000-0000-0000-0000-000000000004';
update public.todos set status = 'open' where id = '50000000-0000-0000-0000-000000000004';
delete from public.todos where id = '50000000-0000-0000-0000-000000000004';
select is(pg_temp.fresh(), 'nothing', 'an unshared todo notifies nobody');
update public.todos set title = 'flights to Rome', description = 'aisle', due_date = '2030-01-01' where id = '50000000-0000-0000-0000-000000000001';
select pg_temp.act_as('f2');
select public.set_todo_description('50000000-0000-0000-0000-000000000001', 'exit row', 1);
select is(pg_temp.fresh(), 'nothing', 'title, due date and description edits notify nobody');

-- 1.1 privacy and grants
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

-- 3.1 claiming
select pg_temp.act_system();
select is(
  (select count(*)::int from public.notifications
   where email_due_at is not null and email_due_at <> created_at + interval '30 seconds'),
  0, 'emails are due 30 seconds after the event');

delete from public.notifications;
create function pg_temp.due() returns void language sql as
  $$ update public.notifications set email_due_at = now() - interval '1 second'
     where email_due_at is not null and email_sent_at is null and email_dropped_at is null $$;
create function pg_temp.claim() returns text language sql as
  $$ select coalesce(string_agg(kind || ' -> ' || email, ', '), 'nothing') from public.claim_due_emails() $$;
create function pg_temp.sam(s text) returns void language plpgsql as $$
begin perform pg_temp.act_as('f2'); perform public.set_todo_status('50000000-0000-0000-0000-000000000001', s); perform pg_temp.act_system(); end $$;
create function pg_temp.alice(s text) returns void language plpgsql as $$
begin perform pg_temp.act_as('f1'); perform public.set_todo_status('50000000-0000-0000-0000-000000000001', s); perform pg_temp.act_system(); end $$;

select pg_temp.sam('done');
select is(pg_temp.claim(), 'nothing', 'not due yet');
select pg_temp.due();
select is(pg_temp.claim(), 'done_by_recipient -> alice@notify.test', 'due, still done, unread');
select is(pg_temp.claim(), 'nothing', 'a claimed email is leased');
select public.mark_email_failed(id) from public.notifications;
select pg_temp.due();
select is(pg_temp.claim(), 'done_by_recipient -> alice@notify.test', 'a failed email is retried');
select public.mark_email_sent(id) from public.notifications;
select pg_temp.due();
select is(pg_temp.claim(), 'nothing', 'a sent email is not sent again');

delete from public.notifications;
select pg_temp.sam('accepted');
delete from public.notifications;
select pg_temp.sam('done');
update public.notifications set read_at = now();
select pg_temp.due();
select is(pg_temp.claim(), 'nothing', 'already read');

delete from public.notifications;
select pg_temp.sam('accepted');
delete from public.notifications;
select pg_temp.sam('done');
update public.todos set status = 'accepted' where id = '50000000-0000-0000-0000-000000000001';
select pg_temp.due();
select is(pg_temp.claim(), 'nothing', 'done then undone');

delete from public.notifications;
select pg_temp.sam('done');
select pg_temp.sam('accepted');
select pg_temp.sam('done');
select pg_temp.due();
select is(pg_temp.claim(), 'done_by_recipient -> alice@notify.test', 'flapping sends once');
select is((select count(*)::int from public.notifications where email_dropped_at is not null), 1, 'the earlier done email was dropped');

delete from public.notifications;
select pg_temp.alice('accepted');
select pg_temp.due();
select is(pg_temp.claim(), 'reopened_by_owner -> sam@notify.test', 'reopened by owner emails Sam');
delete from public.notifications;
select pg_temp.alice('done');
select pg_temp.alice('accepted');
select pg_temp.alice('done');
select pg_temp.due();
select is(pg_temp.claim(), 'nothing', 'reopened then finished');

delete from public.notifications;
select pg_temp.alice('accepted');
select pg_temp.due();
update public.notifications set email_attempts = 5;
select is(pg_temp.claim(), 'nothing', 'five attempts is the limit');

delete from public.notifications;
select pg_temp.alice('done');
select pg_temp.alice('accepted');
delete from public.notifications where kind <> 'reopened_by_owner';
select pg_temp.act_as('f1');
select public.revoke_share('50000000-0000-0000-0000-000000000001');
select pg_temp.act_system();
select is((select string_agg(kind, ',' order by id) from public.notifications where kind = 'revoked'), 'revoked', 'revoking an accepted share notifies once');
delete from public.notifications where kind = 'revoked';
select pg_temp.due();
select is(pg_temp.claim(), 'nothing', 'no email after a revoke');

-- 1.4 deletion
delete from public.notifications;
select pg_temp.act_as('f2');
select public.accept_share('n5');
select public.set_todo_status('50000000-0000-0000-0000-000000000005', 'done');
select pg_temp.act_as('f1');
delete from public.todos where id = '50000000-0000-0000-0000-000000000005';
select pg_temp.act_system();
select results_eq($$select actor_name, todo_title from public.notifications where kind = 'deleted'$$, $$values ('Alice'::text, 'bank'::text)$$, 'deletion notifies the recipient and the row survives with its title');
select pg_temp.due();
select is(pg_temp.claim(), 'nothing', 'no email about a deleted todo');

delete from public.notifications;
insert into public.todos (id, owner_id, title) values ('50000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-0000000000f1', 'last');
insert into public.todo_shares (todo_id, mode, token_hash, recipient_id, accepted_at) values ('50000000-0000-0000-0000-000000000006', 'link', pg_temp.hash('n6'), '00000000-0000-0000-0000-0000000000f2', now());
delete from auth.users where id = '00000000-0000-0000-0000-0000000000f1';
select is((select count(*)::int from public.notifications), 0, 'deleting a user account creates nothing');

select * from finish();
rollback;
