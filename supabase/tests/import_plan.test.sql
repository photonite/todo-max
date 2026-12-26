begin;
create extension if not exists pgtap with schema extensions;
select no_plan();

create function pg_temp.act(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;
-- A top-level card as the server sends it: the given fields over the defaults.
create function pg_temp.card(p_title text, p_extra jsonb default '{}') returns jsonb language sql as $$
  select jsonb_build_object('title', p_title, 'kind', 'todo', 'description', null, 'due_date', null, 'color', 'blue', 'paper', 'plain',
    'frame', null, 'size', null, 'status', 'open', 'attachments', '[]'::jsonb, 'cards', '[]'::jsonb) || p_extra
$$;
create function pg_temp.into(p_place jsonb, variadic p_cards jsonb[]) returns jsonb language sql as $$
  select jsonb_build_object('groups', jsonb_build_array(jsonb_build_object('board', null, 'place', p_place, 'cards', to_jsonb(p_cards))))
$$;
-- Only the importer's own cards, so other data in the database changes nothing.
create function pg_temp.id(p_title text) returns uuid language sql security definer as $$
  select id from public.todos where title = p_title and owner_id::text like 'a1000000-%'
$$;
create function pg_temp.made(variadic p_titles text[]) returns bigint language sql security definer as $$
  select count(*) from public.todos where title = any(p_titles) and owner_id::text like 'a1000000-%'
$$;
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users (id, email) values
  ('a1000000-0000-0000-0000-000000000001', 'importer@example.test'),
  ('a1000000-0000-0000-0000-000000000002', 'import-other@example.test'),
  ('a1000000-0000-0000-0000-000000000003', 'import-full@example.test');
insert into public.boards (id, user_id, name, color, position) values
  ('a1000000-0000-0000-0000-000000000011', 'a1000000-0000-0000-0000-000000000001', 'Own', 'blue', 1),
  ('a1000000-0000-0000-0000-000000000012', 'a1000000-0000-0000-0000-000000000002', 'Not yours', 'pink', 1),
  ('a1000000-0000-0000-0000-000000000013', 'a1000000-0000-0000-0000-000000000001', 'Team', 'green', 2);
-- A person with the most boards they can have.
insert into public.boards (user_id, name, color, position)
  select 'a1000000-0000-0000-0000-000000000003', 'Full ' || n, 'yellow', n from generate_series(1, 11) n;

select pg_temp.act('a1000000-0000-0000-0000-000000000001');
select public.share_board('a1000000-0000-0000-0000-000000000013');

-- Where a card file's cards go.
select lives_ok($$select public.import_plan(pg_temp.into('{"kind":"unsorted"}', pg_temp.card('Imported loose', '{"kind":"note","description":"kept"}')))$$, 'a card file goes to Unsorted');
select is((select description from public.todos where id = pg_temp.id('Imported loose')), 'kept', 'with its description');
select is_empty($$select 1 from public.todo_focus where todo_id = pg_temp.id('Imported loose') union all select 1 from public.todo_boards where todo_id = pg_temp.id('Imported loose')$$, 'Unsorted is on no board and not on Focus');

select lives_ok($$select public.import_plan(pg_temp.into('{"kind":"focus"}', pg_temp.card('Imported focus')))$$, 'a card file goes to Focus');
select isnt_empty($$select 1 from public.todo_focus where todo_id = pg_temp.id('Imported focus')$$, 'it is on Focus');

select lives_ok($$select public.import_plan(pg_temp.into('{"kind":"board","board":"a1000000-0000-0000-0000-000000000011","shared":false}', pg_temp.card('Imported own', '{"frame":"heart","size":"large"}')))$$, 'a card file goes to an own board');
select is((select board_id from public.todo_boards where todo_id = pg_temp.id('Imported own')), 'a1000000-0000-0000-0000-000000000011'::uuid, 'it is on that board');
select is((select frame from public.todo_frames where todo_id = pg_temp.id('Imported own')), 'heart', 'with its frame');

select lives_ok($$select public.import_plan(pg_temp.into('{"kind":"board","board":"a1000000-0000-0000-0000-000000000013","shared":true}', pg_temp.card('Imported shared')))$$, 'a card file goes to a shared board');
select isnt_empty($$select 1 from public.board_cards where board_id = 'a1000000-0000-0000-0000-000000000013' and todo_id = pg_temp.id('Imported shared')$$, 'it is the board''s card');

-- A board file: the board, its cards, what is inside them, attachments and statuses.
create temp table board_made as select public.import_plan(jsonb_build_object('groups', jsonb_build_array(jsonb_build_object(
  'board', jsonb_build_object('name', 'Imported board', 'color', 'pink', 'surface', 'cork', 'tint', 'natural', 'sort', 'oldest', 'position', 5000),
  'cards', jsonb_build_array(pg_temp.card('Imported trip', jsonb_build_object(
    'attachments', jsonb_build_array(jsonb_build_object('name', 'Map', 'url', 'https://example.test/map')),
    'cards', jsonb_build_array(
      jsonb_build_object('title', 'Imported pack', 'kind', 'todo', 'description', 'bags', 'due_date', '2027-01-02', 'status', 'done', 'attachments', '[]'::jsonb, 'cards', '[]'::jsonb),
      jsonb_build_object('title', 'Imported book', 'kind', 'todo', 'description', null, 'due_date', null, 'status', 'in_progress', 'attachments', '[]'::jsonb, 'cards', '[]'::jsonb)
    )
  ))))))) as id;
grant select on board_made to authenticated;
select is((select name || ' ' || sort || ' ' || surface from public.boards where id = (select id from board_made)), 'Imported board oldest cork', 'the board is made, with its sort and surface');
select is((select board_id from public.todo_boards where todo_id = pg_temp.id('Imported trip')), (select id from board_made), 'its card is on it');
-- Read as the database, which sees every column.
reset role;
select is((select parent_id from public.todos where id = pg_temp.id('Imported pack')), pg_temp.id('Imported trip'), 'a card inside is inside it');
select is((select status || ' ' || description || ' ' || due_date from public.todos where id = pg_temp.id('Imported pack')), 'done bags 2027-01-02', 'with its status, description and due date');
select is((select status from public.todos where id = pg_temp.id('Imported book')), 'in_progress', 'a card inside can be in progress');
select is((select name from public.todo_attachments where todo_id = pg_temp.id('Imported trip')), 'Map', 'attachments come too');

select pg_temp.act('a1000000-0000-0000-0000-000000000001');

-- A failure part-way keeps nothing.
select throws_ok($$select public.import_plan(pg_temp.into('{"kind":"unsorted"}', pg_temp.card('Part one'), pg_temp.card('Part two'), pg_temp.card('Part three', '{"frame":"nope"}')))$$,
  '23514', null, 'a bad value on the third card fails the import');
select is(pg_temp.made('Part one', 'Part two', 'Part three'), 0::bigint, 'and none of its cards is kept');

select throws_ok($$select public.import_plan(jsonb_build_object('groups', jsonb_build_array(
  jsonb_build_object('board', null, 'place', '{"kind":"unsorted"}'::jsonb, 'cards', jsonb_build_array(pg_temp.card('Before clash'))),
  jsonb_build_object('board', jsonb_build_object('name', 'Own', 'color', 'blue', 'surface', 'dots', 'tint', 'natural', 'sort', 'newest', 'position', 9000), 'cards', '[]'::jsonb))))$$,
  '23505', null, 'a board name already taken fails the import');
select is(pg_temp.made('Before clash'), 0::bigint, 'and what was made before it is not kept');

select throws_ok($$select public.import_plan(pg_temp.into('{"kind":"board","board":"a1000000-0000-0000-0000-000000000012","shared":false}', pg_temp.card('On someone else''s')))$$,
  '42501', null, 'someone else''s board cannot be imported onto');
select is(pg_temp.made('On someone else''s'), 0::bigint, 'and nothing is made');

select throws_ok($$select public.import_plan('{}')$$, '22023', null, 'something that is not a plan is refused');

select pg_temp.act('a1000000-0000-0000-0000-000000000003');
select throws_ok($$select public.import_plan(jsonb_build_object('groups', jsonb_build_array(
  jsonb_build_object('board', null, 'place', '{"kind":"focus"}'::jsonb, 'cards', jsonb_build_array(pg_temp.card('Before limit'))),
  jsonb_build_object('board', jsonb_build_object('name', 'One too many', 'color', 'blue', 'surface', 'dots', 'tint', 'natural', 'sort', 'newest', 'position', 9000), 'cards', '[]'::jsonb))))$$,
  '23514', 'too many boards', 'a board past the limit fails the import');
select is(pg_temp.made('Before limit'), 0::bigint, 'and nothing of it is kept');

select * from finish();
rollback;
