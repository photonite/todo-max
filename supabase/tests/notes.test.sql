begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

-- e1 Lena owns the cards, e2 Sam is a member of "trip", e3 Jo is an outsider.
create function pg_temp.act_as(p text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', '00000000-0000-0000-0000-0000000000' || p, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end; $$;
create function pg_temp.uid(p text) returns uuid language sql as
  $$ select ('00000000-0000-0000-0000-0000000000' || p)::uuid $$;
create function pg_temp.h(p text) returns text language sql as
  $$ select encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;
-- Lookups by title are kept to this test's users (ids starting 00000000-0000-0000-0000-): other data may share a title.
create function pg_temp.id(p text) returns uuid language sql security definer as
  $$ select id from public.todos where title = p and owner_id::text like '00000000-0000-0000-0000-%' $$;
create function pg_temp.kind(p text) returns text language sql security definer as
  $$ select kind from public.todos where title = p and owner_id::text like '00000000-0000-0000-0000-%' $$;
create function pg_temp.status(p text) returns text language sql security definer as
  $$ select coalesce(status, 'none') from public.todos where title = p and owner_id::text like '00000000-0000-0000-0000-%' $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (pg_temp.uid('e1'), 'lena@notes.test', now(), '{"full_name":"Lena"}'),
  (pg_temp.uid('e2'), 'sam@notes.test',  now(), '{"full_name":"Sam"}'),
  (pg_temp.uid('e3'), 'jo@notes.test',   now(), '{"full_name":"Jo"}');

select pg_temp.act_as('e1');
insert into public.todos (owner_id, title, color) values (pg_temp.uid('e1'), 'trip', 'pink');
select public.replace_todo_link(pg_temp.id('trip'), pg_temp.h('trip'));
select pg_temp.act_as('e2'); select public.accept_share('trip');
select pg_temp.act_as('e1');

-- Kinds
select is(pg_temp.kind('trip'), 'todo', 'a card made without a kind is a todo');
insert into public.todos (owner_id, title) values (pg_temp.uid('e1'), 'fresh');
select is(pg_temp.status('fresh'), 'open', '...and a new todo starts open');

insert into public.todos (owner_id, title, kind) values (pg_temp.uid('e1'), 'plan', 'note');
select is(pg_temp.kind('plan'), 'note', 'a note can be made');
select is(pg_temp.status('plan'), 'none', '...and has no status');
select throws_ok($$insert into public.todos (owner_id, title, kind, due_date) values (pg_temp.uid('e1'), 'dated', 'note', current_date)$$,
  '23514', null, 'a note cannot have a due date');
select throws_ok($$insert into public.todos (owner_id, title, kind) values (pg_temp.uid('e1'), 'odd', 'memo')$$,
  '23514', null, 'only the known kinds are accepted');
select throws_ok($$update public.todos set status = 'done' where title = 'plan'$$,
  '23514', null, 'a note cannot be completed');
select throws_ok($$update public.todos set due_date = current_date where title = 'plan'$$,
  '23514', null, 'a note cannot be given a due date');
select throws_ok($$update public.todos set kind = 'todo' where title = 'plan'$$,
  '42501', null, 'the kind is not changed by updating the row');

-- Nesting of every kind in every kind
select lives_ok($$select public.add_subtask(pg_temp.id('trip'), 'hotel ideas', 'note')$$, 'a todo can hold a note');
select is(pg_temp.kind('hotel ideas'), 'note', '...which is a note');
select lives_ok($$select public.add_subtask(pg_temp.id('plan'), 'book flights', 'todo')$$, 'a note can hold a todo');
select is(pg_temp.status('book flights'), 'open', '...which is open');
select lives_ok($$select public.add_subtask(pg_temp.id('plan'), 'sub note', 'note')$$, 'a note can hold a note');
select lives_ok($$select public.add_subtask(pg_temp.id('trip'), 'plain')$$, 'a card added without a kind is a todo');
select is(pg_temp.kind('plain'), 'todo', '...as before');
select throws_ok($$select public.add_subtask(pg_temp.id('trip'), 'x', 'memo')$$, '22023', null, 'an unknown kind is refused');

select pg_temp.act_as('e2');
select lives_ok($$select public.add_subtask(pg_temp.id('trip'), 'sam note', 'note')$$, 'a member can add a note');
select pg_temp.act_as('e3');
select throws_ok($$select public.add_subtask(pg_temp.id('trip'), 'jo note', 'note')$$, '42501', null, 'an outsider cannot');
select pg_temp.act_as('e1');

-- Depth: the limit counts every kind
create function pg_temp.dig(p_from text, p_levels integer) returns void language plpgsql as $$
declare cur uuid := pg_temp.id(p_from);
begin
  for i in 1..p_levels loop
    cur := public.add_subtask(cur, 'level ' || i, case when i % 2 = 0 then 'note' else 'todo' end);
  end loop;
end; $$;
insert into public.todos (owner_id, title, kind) values (pg_temp.uid('e1'), 'deep', 'note');
select lives_ok($$select pg_temp.dig('deep', 9)$$, 'cards of mixed kinds nest down to ten levels');
select throws_ok($$select public.add_subtask(pg_temp.id('level 9'), 'too deep', 'note')$$, '23514', null, '...and no further');

-- Assignment
select throws_ok($$select public.assign_todo(pg_temp.id('plan'), pg_temp.uid('e1'))$$, '23514', null, 'a note cannot be assigned');
select lives_ok($$select public.assign_todo(pg_temp.id('trip'), pg_temp.uid('e2'))$$, 'a todo still can');

-- Changing kind
select throws_ok($$select public.set_card_kind(pg_temp.id('plan'), 'memo')$$, '22023', null, 'an unknown kind is refused when changing');
select public.set_card_kind(pg_temp.id('plan'), 'todo');
select is(pg_temp.kind('plan') || ':' || pg_temp.status('plan'), 'todo:open', 'a note becomes an open todo');
update public.todos set due_date = current_date where title = 'plan';
select public.assign_todo(pg_temp.id('plan'), pg_temp.uid('e1'));
select public.set_card_kind(pg_temp.id('plan'), 'note');
select is(pg_temp.kind('plan') || ':' || pg_temp.status('plan'), 'note:none', 'a todo becomes a note without a status');
select is((select due_date from public.todos where title = 'plan'), null, '...without its due date');
select is((select count(*)::int from public.todo_assignees where todo_id = pg_temp.id('plan')), 0, '...and without assignees');
select is((select count(*)::int from public.todo_activity where todo_id = pg_temp.id('plan') and kind = 'kind_changed'), 2, 'both changes are in its activity');
select is((select count(*)::int from public.todo_activity where todo_id = pg_temp.id('plan') and kind in ('reopened', 'done', 'undone')), 0, '...and are not logged as a completion or a reopening');
select pg_temp.act_as('e2');
select throws_ok($$select public.set_card_kind(pg_temp.id('trip'), 'note')$$, '42501', null, 'a member who does not manage the card cannot change its kind');
select pg_temp.act_as('e1');

-- A done todo that becomes a note is not reported as reopened
insert into public.todos (owner_id, title, status) values (pg_temp.uid('e1'), 'finished', 'done');
select public.set_card_kind(pg_temp.id('finished'), 'note');
select is(pg_temp.status('finished'), 'none', 'a done todo can become a note');

select * from finish();
rollback;
