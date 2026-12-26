begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test'),
  ('00000000-0000-0000-0000-00000000000c', 'c@example.test'),
  ('00000000-0000-0000-0000-00000000000d', 'd@example.test');
insert into public.todos (id, owner_id, title) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'A todo');
insert into public.todos (id, owner_id, parent_id, title) values
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'A subtask');
insert into public.todo_members (todo_id, user_id) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000000c');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select lives_ok($$insert into public.todo_frames (todo_id, frame) values ('10000000-0000-0000-0000-000000000001', 'marker')$$, 'the owner frames their todo');
select lives_ok($$update public.todo_frames set frame = 'tape'$$, 'and changes the frame');
select lives_ok($$update public.todo_frames set frame = 'stars'$$, 'stars is a frame');
select lives_ok($$update public.todo_frames set frame = 'flowers'$$, 'so is flowers');
select lives_ok($$update public.todo_frames set frame = 'glitter'$$, 'and glitter');
select lives_ok($q$do $x$ declare f text; begin foreach f in array array['paperclip','washi','fire','heart','corners','seal','pushpin','binder','stitched','stamp','rainbow','polaroid','ribbon','moon','sun','butterfly','sunflower','vacation','flight','trip','wedding','sport','shopping','gift','birthday','party','school','work','urgent','idea','done','deadline'] loop update public.todo_frames set frame = f; end loop; end $x$$q$, 'and the rest of them');
select lives_ok($$update public.todo_frames set frame = 'paw'$$, 'the paw is a frame');
select lives_ok($q$do $x$ declare f text; begin foreach f in array array['home','cleaning','plant','key','cat','piggy','health','gym','coffee','pizza','calendar','call','mail','place','car','shopping-cart','book','movie','music','camera','trophy','rocket','christmas','snow','rain','rainbow-sticker'] loop update public.todo_frames set frame = f; end loop; end $x$$q$, 'and so are the other everyday stickers');
select throws_ok($$update public.todo_frames set frame = 'gold'$$, '23514', null, 'an unknown frame is refused');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is_empty('select * from public.todo_frames', 'a member does not see the owner''s frame');
select lives_ok($$insert into public.todo_frames (todo_id, frame) values ('10000000-0000-0000-0000-000000000001', 'dashed')$$, 'a member frames the todo for themselves');
select is((select string_agg(frame, ',') from public.todo_frames), 'dashed', 'and sees only their own');
select throws_ok($$insert into public.todo_frames (user_id, todo_id, frame) values ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000002', 'double')$$, '42501', null, 'nobody frames on someone else''s behalf');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}', true);
select lives_ok($$insert into public.todo_frames (todo_id, frame) values ('10000000-0000-0000-0000-000000000002', 'double')$$, 'someone invited to a subtask frames it');
select throws_ok($$insert into public.todo_frames (todo_id, frame) values ('10000000-0000-0000-0000-000000000001', 'double')$$, '42501', null, 'but not the todo above it');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}', true);
select throws_ok($$insert into public.todo_frames (todo_id, frame) values ('10000000-0000-0000-0000-000000000001', 'marker')$$, '42501', null, 'an outsider frames nothing');
select is_empty('delete from public.todo_frames returning todo_id', 'and removes nobody''s frames');

reset role;
-- Only this test's todos: other data may be in the database.
select is((select count(*)::int from public.todo_frames where todo_id in ('10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002')), 3, 'all three frames are intact');
select is_empty($$select 1 from pg_publication_tables where tablename = 'todo_frames'$$, 'frames are not broadcast over realtime');
delete from public.todos where id = '10000000-0000-0000-0000-000000000001';
select is_empty($$select * from public.todo_frames where todo_id in ('10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002')$$, 'deleting a todo removes its frames');

select * from finish();
rollback;
