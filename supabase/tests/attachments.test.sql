begin;
create extension if not exists pgtap with schema extensions;
select no_plan();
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
-- Lookups by title are kept to this test's users (ids starting 00000000-0000-0000-0000-): other data may share a title.
create function pg_temp.id(p text) returns uuid language sql security definer as
  $$ select id from public.todos where title = p and owner_id::text like '00000000-0000-0000-0000-%' $$;
create function pg_temp.att(p text) returns uuid language sql security definer as
  $$ select id from public.todo_attachments where name = p $$;
create function pg_temp.sees() returns text language sql as
  $$ select coalesce(string_agg(name, ',' order by name), '-') from public.todo_attachments $$;

insert into auth.users (id, email) values
  (pg_temp.uid('a1'), 'owner@att.test'), (pg_temp.uid('a2'), 'member@att.test'),
  (pg_temp.uid('a3'), 'guest@att.test'), (pg_temp.uid('a4'), 'out@att.test');
select pg_temp.act_as('a1');
insert into public.todos (owner_id, title) values (pg_temp.uid('a1'), 'wedding');
select public.add_subtask(pg_temp.id('wedding'), 'flowers');
select pg_temp.act_system();
insert into public.todo_members (todo_id, user_id) values
  (pg_temp.id('wedding'), pg_temp.uid('a2')), (pg_temp.id('flowers'), pg_temp.uid('a3'));
delete from public.notifications;

select pg_temp.act_as('a2');
select lives_ok($$ select public.add_attachment(pg_temp.id('wedding'), 'Budget', 'https://docs.google.com/x') $$, 'a member attaches');
select throws_ok($$ select public.add_attachment(pg_temp.id('wedding'), 'bad', 'javascript:alert(1)') $$, '23514', null, 'javascript: is refused');
select throws_ok($$ select public.add_attachment(pg_temp.id('wedding'), 'bad', 'file:///etc/passwd') $$, '23514', null, 'file: is refused');
select throws_ok($$ select public.add_attachment(pg_temp.id('wedding'), '  ', 'https://a.test') $$, '23514', null, 'a blank name is refused');
select throws_ok($$ insert into public.todo_attachments (todo_id, name, url) values (pg_temp.id('wedding'), 'x', 'https://a.test') $$, '42501', null, 'no direct writes');

select pg_temp.act_system();
select is((select string_agg(p.email, ',') from public.notifications n join auth.users p on p.id = n.user_id where n.kind = 'attached'), 'owner@att.test', 'the others are notified, not the actor');
select is((select count(*)::int from public.notifications where kind = 'attached' and email_due_at is not null), 0, 'without email');
select is((select string_agg(todo_title, ',') from public.notifications where kind = 'attached'), 'wedding', 'naming the todo and not the file');

select pg_temp.act_as('a3');
select is(pg_temp.sees(), '-', 'someone invited to a subtask does not see what is attached above');
select throws_ok($$ select public.add_attachment(pg_temp.id('wedding'), 'x', 'https://a.test') $$, '42501', null, 'or attach there');
select lives_ok($$ select public.add_attachment(pg_temp.id('flowers'), 'Roses', 'https://roses.test') $$, 'they attach to their subtask');
select pg_temp.act_as('a2');
select is(pg_temp.sees(), 'Budget,Roses', 'people above see attachments below');
select ok(not public.remove_attachment(pg_temp.att('Roses')), 'a member cannot remove someone else''s');
select pg_temp.act_as('a4');
select is(pg_temp.sees(), '-', 'an outsider sees nothing');
select ok(not public.remove_attachment(pg_temp.att('Budget')), 'and removes nothing');

select pg_temp.act_as('a3');
select ok(public.remove_attachment(pg_temp.att('Roses')), 'the person who attached it removes it');
select pg_temp.act_system();
delete from public.notifications;
select pg_temp.act_as('a1');
select is((select next from public.todo_activity where todo_id = pg_temp.id('wedding') and kind = 'attached'), 'Budget', 'the activity has the name while it exists');
select ok(public.remove_attachment(pg_temp.att('Budget')), 'a manager removes someone else''s');
select is((select count(*)::int from public.todo_activity where todo_id = pg_temp.id('wedding') and (next = 'Budget' or previous = 'Budget')), 0, 'and the name is gone from the activity');
select is((select string_agg(kind, ',' order by id) from public.todo_activity where todo_id = pg_temp.id('wedding') and kind in ('attached', 'detached')), 'attached,detached', 'both events remain');
select pg_temp.act_system();
select is((select count(*)::int from public.notifications where kind = 'attached'), 0, 'removing notifies nobody');

select pg_temp.act_as('a1');
select public.add_attachment(pg_temp.id('wedding'), 'f' || g, 'https://a.test/' || g) from generate_series(1, 20) g;
select throws_ok($$ select public.add_attachment(pg_temp.id('wedding'), 'one more', 'https://a.test') $$, '54000', null, 'the 21st is refused');
delete from public.todos where title = 'wedding';
select pg_temp.act_system();
select is((select count(*)::int from public.todo_attachments where name like 'f%'), 0, 'deleting the todo deletes its attachments');
select * from finish();
rollback;
