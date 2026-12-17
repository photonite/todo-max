begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- b1 owner Alice, b2 Sam, b3 Mia (members), b4 Jo (unconnected)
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
  $$ select '70000000-0000-0000-0000-000000000001'::uuid $$;
create function pg_temp.status() returns text language sql security definer as
  $$ select status from public.todos where id = '70000000-0000-0000-0000-000000000001' $$;
create function pg_temp.notes() returns text language sql security definer as
  $$ select coalesce(string_agg(kind, ',' order by kind), 'none') from public.notifications where todo_id = '70000000-0000-0000-0000-000000000001' $$;
create function pg_temp.emails() returns int language sql security definer as
  $$ select count(*)::int from public.notifications where todo_id = '70000000-0000-0000-0000-000000000001' and email_due_at is not null $$;
create function pg_temp.set(p text, s text) returns void language plpgsql as $$
begin perform pg_temp.act_as(p); perform public.set_todo_status(pg_temp.t(), s); end $$;
create function pg_temp.undo(p text) returns boolean language plpgsql as $$
begin perform pg_temp.act_as(p); return public.undo_complete(pg_temp.t()); end $$;
create function pg_temp.fresh(s text) returns void language plpgsql as $$
begin
  perform pg_temp.act_system();
  alter table public.todos disable trigger user;
  update public.todos set status = s where id = pg_temp.t();
  alter table public.todos enable trigger user;
  delete from public.notifications;
  delete from private.completions;
end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (pg_temp.uid('b1'), 'alice@polish.test', now(), '{"full_name":"Alice","avatar_url":"https://lh3.googleusercontent.com/a/alice"}'),
  (pg_temp.uid('b2'), 'sam@polish.test',   now(), '{"full_name":"Sam","picture":"https://lh3.googleusercontent.com/a/sam"}'),
  (pg_temp.uid('b3'), 'mia@polish.test',   now(), '{"full_name":"Mia"}'),
  (pg_temp.uid('b4'), 'jo@polish.test',    now(), '{"full_name":"Jo","avatar_url":"https://tracker.test/pixel.gif"}');
insert into public.todos (id, owner_id, title) values (pg_temp.t(), pg_temp.uid('b1'), 'plan the trip');

-- Color and paper
select ok((select color in ('yellow','pink','blue','green','orange','lilac') from public.todos where id = pg_temp.t()), 'a todo gets one of the six colors by default');
select is((select paper from public.todos where id = pg_temp.t()), 'plain', 'paper defaults to plain');
select throws_ok($$ update public.todos set color = 'brown' where id = pg_temp.t() $$, '23514', null, 'an unknown color is rejected');
select throws_ok($$ update public.todos set paper = 'papyrus' where id = pg_temp.t() $$, '23514', null, 'an unknown paper is rejected');

insert into public.todo_members (todo_id, user_id) values (pg_temp.t(), pg_temp.uid('b2')), (pg_temp.t(), pg_temp.uid('b3'));
select pg_temp.fresh('accepted');
select pg_temp.act_as('b1');
update public.todos set color = 'blue', paper = 'hstripes' where id = pg_temp.t();
select is((select color || ' ' || paper from public.todos where id = pg_temp.t()), 'blue hstripes', 'the owner changes color and paper');
update public.todos set paper = 'kraft' where id = pg_temp.t();
select is((select paper from public.todos where id = pg_temp.t()), 'kraft', 'kraft paper is allowed');
update public.todos set paper = 'crumpled' where id = pg_temp.t();
select is((select paper from public.todos where id = pg_temp.t()), 'crumpled', 'crumpled paper is allowed');
update public.todos set paper = 'vstripes' where id = pg_temp.t();
select is((select paper from public.todos where id = pg_temp.t()), 'vstripes', 'vertical stripes are allowed');
update public.todos set paper = 'checks' where id = pg_temp.t();
select is((select paper from public.todos where id = pg_temp.t()), 'checks', 'checked paper is allowed');
update public.todos set paper = 'polka' where id = pg_temp.t();
select is((select paper from public.todos where id = pg_temp.t()), 'polka', 'polka dots are allowed');
update public.todos set paper = 'clouds' where id = pg_temp.t();
select is((select paper from public.todos where id = pg_temp.t()), 'clouds', 'the newest papers are allowed');
select throws_ok($$ update public.todos set paper = 'torn' where id = pg_temp.t() $$, '23514', null, 'the retired torn paper is gone');
select throws_ok($$ update public.todos set paper = 'lined' where id = pg_temp.t() $$, '23514', null, 'the retired papers are gone');
update public.todos set paper = 'hstripes' where id = pg_temp.t();
select is(pg_temp.notes(), 'none', 'changing the look notifies nobody');
select pg_temp.act_as('b2');
select throws_ok($$ update public.todos set color = 'pink', paper = 'checks' where id = pg_temp.t() $$, '42501', null, 'a member cannot change them');

-- Photos
select pg_temp.act_system();
select is((select avatar_url from public.profiles where id = pg_temp.uid('b1')), 'https://lh3.googleusercontent.com/a/alice', 'avatar_url from Google is kept');
select is((select avatar_url from public.profiles where id = pg_temp.uid('b2')), 'https://lh3.googleusercontent.com/a/sam', 'picture is used when there is no avatar_url');
select is((select avatar_url from public.profiles where id = pg_temp.uid('b3')), null, 'no photo is null');
select is((select avatar_url from public.profiles where id = pg_temp.uid('b4')), null, 'another host is not stored');
update auth.users set raw_user_meta_data = '{"avatar_url":"https://lh3.googleusercontent.com.evil.test/x"}' where id = pg_temp.uid('b3');
select is((select avatar_url from public.profiles where id = pg_temp.uid('b3')), null, 'a lookalike host is not stored');
update auth.users set raw_user_meta_data = '{"avatar_url":"https://tracker.test/x"}' where id = pg_temp.uid('b2');
select is((select avatar_url from public.profiles where id = pg_temp.uid('b2')), null, 'changing to another host later clears the photo');
select pg_temp.act_as('b4');
select is_empty($$ select 1 from public.profiles where id = pg_temp.uid('b1') $$, 'an unconnected user reads neither name nor photo');
select pg_temp.act_as('b2');
select is((select avatar_url from public.profiles where id = pg_temp.uid('b1')), 'https://lh3.googleusercontent.com/a/alice', 'a member sees the owner''s photo');

-- Undo: restores in_progress, takes back notifications and the email
select pg_temp.fresh('in_progress');
select pg_temp.set('b2', 'done');
select is(pg_temp.notes(), 'done_by_recipient,done_by_recipient', 'completing notifies the others');
select is(pg_temp.emails(), 1, 'and schedules the owner''s email');
select is(pg_temp.undo('b2'), true, 'the completer can undo');
select is(pg_temp.status(), 'in_progress', 'status is in_progress again');
select is(pg_temp.notes(), 'none', 'the finished notifications are gone and there is no reopened one');
select is(pg_temp.emails(), 0, 'no email is left scheduled');
select is(pg_temp.undo('b2'), false, 'undo works once');

-- Owner undo sends no reopen email
select pg_temp.fresh('accepted');
select pg_temp.set('b1', 'done');
select is(pg_temp.undo('b1'), true, 'the owner can undo their own completion');
select is(pg_temp.status(), 'accepted', 'back to accepted');
select is(pg_temp.emails(), 0, 'no reopened email to members');

-- Older notifications survive
select pg_temp.fresh('accepted');
insert into public.notifications (user_id, kind, todo_id, actor_name, todo_title, created_at)
  values (pg_temp.uid('b1'), 'done_by_recipient', pg_temp.t(), 'Mia', 'plan the trip', now() - interval '1 hour');
select pg_temp.set('b2', 'done');
select is(pg_temp.undo('b2'), true, 'undo with older history');
select is(pg_temp.notes(), 'done_by_recipient', 'only the older notification remains');

-- Refusals
select pg_temp.fresh('in_progress');
select pg_temp.set('b2', 'done');
select is(pg_temp.undo('b3'), false, 'another member cannot undo it');
select is(pg_temp.undo('b1'), false, 'nor can the owner');
select is(pg_temp.undo('b4'), false, 'nor an outsider');
select is(pg_temp.status(), 'done', 'it is still done');
select pg_temp.act_as('b2');
select throws_ok($$ select public.set_todo_status(pg_temp.t(), 'in_progress') $$, '23514', null, 'done to in_progress is still refused outside undo');
select throws_ok($$ select * from private.completions $$, '42501', null, 'clients cannot read or forge completion records');

select pg_temp.act_system();
update private.completions set completed_at = now() - interval '31 seconds';
select is(pg_temp.undo('b2'), false, 'too late after 30 seconds');
select is(pg_temp.status(), 'done', 'still done after a late undo');

select pg_temp.fresh('in_progress');
select pg_temp.set('b2', 'done');
select pg_temp.set('b3', 'accepted');
select is(pg_temp.undo('b2'), false, 'no undo after someone reopened it');
select is(pg_temp.status(), 'accepted', 'the reopen stands');

select pg_temp.fresh('in_progress');
select pg_temp.set('b2', 'done');
select pg_temp.act_as('b1');
select public.remove_member(pg_temp.t(), pg_temp.uid('b2'));
select is(pg_temp.undo('b2'), false, 'a removed member cannot undo');

-- Everyone gone since the completion
select pg_temp.fresh('in_progress');
select pg_temp.set('b1', 'done');
select public.remove_member(pg_temp.t(), pg_temp.uid('b3'));
select is(pg_temp.undo('b1'), true, 'owner undoes after the last member went');
select is(pg_temp.status(), 'open', 'with nobody left it returns to open');

select * from finish();
rollback;
