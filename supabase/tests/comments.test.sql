begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- d1 owner Alice, d2 Sam, d3 Mia, d4 Jo (outsider)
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
create function pg_temp.uid(p text) returns uuid language sql as
  $$ select ('00000000-0000-0000-0000-0000000000' || p)::uuid $$;
create function pg_temp.t() returns uuid language sql as
  $$ select '72000000-0000-0000-0000-000000000001'::uuid $$;
create function pg_temp.h(p text) returns text language sql as
  $$ select encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;
create function pg_temp.id_of(p text) returns bigint language sql security definer as
  $$ select id from public.todo_entries where body = p $$;
-- Someone's unread comment notification, as "count names", or "none".
create function pg_temp.unread(p text) returns text language sql security definer as $$
  select coalesce((select comment_count || ' ' || array_to_string(actor_names, ',') from public.notifications
    where kind = 'commented' and read_at is null and todo_id = pg_temp.t() and user_id = pg_temp.uid(p)), 'none');
$$;
-- Makes everything due, then claims, as "email count names".
create function pg_temp.claim() returns text language plpgsql security definer as $$
declare r text;
begin
  update public.notifications set email_due_at = now() - interval '1 second'
    where kind = 'commented' and email_due_at is not null and email_sent_at is null and email_dropped_at is null;
  update public.notifications set email_dropped_at = now() where kind <> 'commented' and email_due_at is not null and email_sent_at is null;
  select coalesce(string_agg(split_part(email, '@', 1) || ' ' || comment_count || ' ' || array_to_string(actor_names, ','), '; ' order by email), 'nothing') into r
    from public.claim_due_emails();
  update public.notifications set email_sent_at = now()
    where kind = 'commented' and email_attempts > 0 and email_sent_at is null and email_dropped_at is null;
  return r;
end; $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (pg_temp.uid('d1'), 'alice@comments.test', now(), '{"full_name":"Alice"}'),
  (pg_temp.uid('d2'), 'sam@comments.test',   now(), '{"full_name":"Sam"}'),
  (pg_temp.uid('d3'), 'mia@comments.test',   now(), '{"full_name":"Mia"}'),
  (pg_temp.uid('d4'), 'jo@comments.test',    now(), '{"full_name":"Jo"}');

select pg_temp.act_as('d1');
insert into public.todos (id, owner_id, title) values (pg_temp.t(), pg_temp.uid('d1'), 'trip');
select lives_ok($$ select public.add_comment(pg_temp.t(), 'note to self') $$, 'the owner can comment on a todo with no members');
select is(pg_temp.unread('d1'), 'none', 'the author is not notified');
select public.replace_todo_link(pg_temp.t(), pg_temp.h('link'));
select pg_temp.act_as('d2'); select public.accept_share('link');

-- Posting and reading
select lives_ok($$ select public.add_comment(pg_temp.t(), E'  found a flight\nwindow seats  ') $$, 'a member can comment');
select is((select author_name || ': ' || body from public.todo_entries order by id desc limit 1), E'Sam: found a flight\nwindow seats', 'it is trimmed, keeps line breaks and carries the author');
select throws_ok($$ select public.add_comment(pg_temp.t(), E'  \n ') $$, '23514', null, 'an empty comment is refused');
select throws_ok($$ select public.add_comment(pg_temp.t(), U&'\200B \FEFF') $$, '23514', null, 'a comment of only invisible characters is refused');
select throws_ok($$ select public.add_comment(pg_temp.t(), repeat('a', 2001)) $$, '23514', null, 'a comment over 2000 characters is refused');
select lives_ok($$ select public.add_comment(pg_temp.t(), repeat('a', 2000)) $$, '2000 characters is fine');
select throws_ok($$ insert into public.todo_entries (todo_id, author_id, author_name, body) values (pg_temp.t(), pg_temp.uid('d1'), 'Alice', 'forged') $$, '42501', null, 'nobody can insert directly, as themselves or anyone else');
select throws_ok($$ update public.todo_entries set body = 'changed' $$, '42501', null, 'nobody can update directly');
select throws_ok($$ delete from public.todo_entries $$, '42501', null, 'nobody can delete directly');

select pg_temp.act_as('d4');
select is((select count(*)::int from public.todo_entries), 0, 'an outsider reads nothing');
select throws_ok($$ select public.add_comment(pg_temp.t(), 'hi') $$, '42501', null, 'an outsider cannot comment');
select is(public.edit_comment(pg_temp.id_of('note to self'), 'mine now'), false, 'an outsider cannot edit');
select is(public.delete_comment(pg_temp.id_of('note to self')), false, 'an outsider cannot delete');

select pg_temp.act_as('d3'); select public.accept_share('link');
select is((select count(*)::int from public.todo_entries), 3, 'a later joiner reads earlier comments');

-- Editing and deleting
select public.add_comment(pg_temp.t(), '12th');
select is(public.edit_comment(pg_temp.id_of('12th'), '14th'), true, 'the author edits');
select ok((select edited_at is not null from public.todo_entries where body = '14th'), 'and it is marked as edited');
select is((select actor_name || ': ' || previous || ' > ' || next from public.todo_activity where kind = 'comment_edited'), 'Mia: 12th > 14th', 'the edit is in the activity, with both texts');
select public.edit_comment(pg_temp.id_of('14th'), '14th');
select is((select count(*)::int from public.todo_activity where kind = 'comment_edited'), 1, 'saving without changes records nothing');
select pg_temp.act_as('d1');
select is(public.edit_comment(pg_temp.id_of('14th'), '15th'), false, 'the owner cannot edit a member''s comment');
select pg_temp.act_as('d2');
select is(public.delete_comment(pg_temp.id_of('14th')), false, 'a member cannot delete someone else''s comment');
select pg_temp.act_as('d1');
create temp table gone as select pg_temp.id_of('14th') as id;
select is(public.delete_comment((select id from gone)), true, 'the owner deletes a member''s comment');
select ok((select body is null and deleted_at is not null from public.todo_entries where id = (select id from gone)), 'a deleted comment keeps no text');
select is((select actor_name || ' / ' || subject_name from public.todo_activity where kind = 'comment_deleted'), 'Alice / Mia', 'the deletion is in the activity, with who deleted whose');
select is((select count(*)::int from public.todo_activity where kind like 'comment_%' and (previous is not null or next is not null)), 0, 'deleting erases the text of its edits too');
select is(public.edit_comment((select id from gone), 'back'), false, 'a deleted comment cannot be edited');

-- Former participants
select pg_temp.act_as('d3');
select public.add_comment(pg_temp.t(), 'mia was here');
select public.leave_todo(pg_temp.t());
select is((select count(*)::int from public.todo_entries), 0, 'someone who left reads nothing');
select throws_ok($$ select public.add_comment(pg_temp.t(), 'hi') $$, '42501', null, 'and cannot comment');
select is(public.edit_comment(pg_temp.id_of('mia was here'), 'x'), false, 'and cannot edit their old comment');
select is(public.delete_comment(pg_temp.id_of('mia was here')), false, 'or delete it');
select pg_temp.act_as('d2');
select is((select author_name from public.todo_entries where body = 'mia was here'), 'Mia', 'their comment stays, with their name');

-- Grouped notifications
select pg_temp.act_system();
delete from public.notifications;
select pg_temp.act_as('d3');
select pg_temp.act_system();
update public.todo_members set ended_at = null, end_reason = null where user_id = pg_temp.uid('d3');
delete from public.notifications;

select pg_temp.act_as('d2');
select public.add_comment(pg_temp.t(), 'one');
select is(pg_temp.unread('d1'), '1 Sam', 'the owner is notified of the first comment');
select is(pg_temp.unread('d3'), '1 Sam', 'so is the other member');
select is(pg_temp.unread('d2'), 'none', 'the author is not');
select public.add_comment(pg_temp.t(), 'two');
select is(pg_temp.unread('d1'), '2 Sam', 'a second comment counts on the same notification');
select pg_temp.act_as('d3');
select public.add_comment(pg_temp.t(), 'three');
select is(pg_temp.unread('d1'), '3 Sam,Mia', 'a second author is added');
select pg_temp.act_system();
select is((select count(*)::int from public.notifications where user_id = pg_temp.uid('d1')), 1, 'it is still one row');

select pg_temp.act_as('d2');
select public.edit_comment(pg_temp.id_of('two'), 'two!');
select is(pg_temp.unread('d1'), '3 Sam,Mia', 'edits are silent');
select public.delete_comment(pg_temp.id_of('two!'));
select is(pg_temp.unread('d1'), '2 Sam,Mia', 'deleting a counted comment counts one fewer');

select pg_temp.act_as('d1');
select public.mark_comments_read(pg_temp.t());
select is(pg_temp.unread('d1'), 'none', 'opening the todo reads the notification');
select is(pg_temp.unread('d3'), '1 Sam', 'and nobody else''s');
select pg_temp.act_as('d2');
select public.add_comment(pg_temp.t(), 'four');
select is(pg_temp.unread('d1'), '1 Sam', 'after reading, a new notification counts only the new comment');
select public.delete_comment(pg_temp.id_of('one'));
select is(pg_temp.unread('d1'), '1 Sam', 'deleting a comment from before it leaves it alone');
select public.delete_comment(pg_temp.id_of('four'));
select is(pg_temp.unread('d1'), 'none', 'deleting the only comment it covers removes it');

-- Emails
select pg_temp.act_system();
delete from public.notifications;
select pg_temp.act_as('d1');
select public.remove_member(pg_temp.t(), pg_temp.uid('d3'));
select pg_temp.act_system();
delete from public.notifications;

select pg_temp.act_as('d2');
select public.add_comment(pg_temp.t(), 'which day?');
select public.add_comment(pg_temp.t(), '12th or 14th?');
select pg_temp.act_system();
select is(pg_temp.claim(), 'alice 2 Sam', 'a burst is one email, counting both');
select pg_temp.act_as('d2');
select public.add_comment(pg_temp.t(), 'hello?');
select pg_temp.act_system();
select is(pg_temp.claim(), 'nothing', 'no second email while unread');
select pg_temp.act_as('d1');
select public.mark_comments_read(pg_temp.t());
select pg_temp.act_as('d2');
select public.add_comment(pg_temp.t(), 'booked');
select pg_temp.act_system();
select is(pg_temp.claim(), 'alice 1 Sam', 'after reading, the next comment emails again');

select pg_temp.act_as('d1');
select public.mark_comments_read(pg_temp.t());
select pg_temp.act_as('d2');
select public.add_comment(pg_temp.t(), 'read me fast');
select pg_temp.act_as('d1');
select public.mark_comments_read(pg_temp.t());
select pg_temp.act_system();
select is(pg_temp.claim(), 'nothing', 'read in time: no email');

select pg_temp.act_as('d2');
select public.add_comment(pg_temp.t(), 'oops');
select public.delete_comment(pg_temp.id_of('oops'));
select pg_temp.act_system();
select is(pg_temp.claim(), 'nothing', 'deleted in time: no email');

select pg_temp.act_as('d1');
select public.add_comment(pg_temp.t(), 'sam, are you there');
select pg_temp.act_as('d2');
select public.leave_todo(pg_temp.t());
select pg_temp.act_system();
select is(pg_temp.claim(), 'nothing', 'access ended before it was due: no email');

select pg_temp.act_as('d1');
delete from public.todos where id = pg_temp.t();
select pg_temp.act_system();
select is((select count(*)::int from public.todo_entries where todo_id = pg_temp.t()), 0, 'deleting the todo deletes its comments');

select * from finish();
rollback;
