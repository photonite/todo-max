begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test');
insert into public.todos (id, owner_id, title) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'A todo');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select results_eq('select title from public.todos', array['A todo'], 'A reads own todo');
select lives_ok($$update public.todos set description = 'x', due_date = '2020-01-01'$$, 'A sets optional fields, past date allowed');
select lives_ok($$update public.todos set description = null, due_date = null$$, 'A clears optional fields');
select throws_ok($$update public.todos set title = '   '$$, '23514', null, 'blank title rejected');
select throws_ok($$update public.todos set description = repeat('a', 2001)$$, '23514', null, 'long description rejected');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is_empty($$select id from public.todos where id = '10000000-0000-0000-0000-000000000001'$$, 'B cannot read A''s todo');
select is_empty($$update public.todos set title = 'hacked' returning id$$, 'B cannot update A''s todo');
select is_empty($$delete from public.todos returning id$$, 'B cannot delete A''s todo');
select throws_ok($$insert into public.todos (owner_id, title) values ('00000000-0000-0000-0000-00000000000a', 'planted')$$, '42501', null, 'B cannot insert a todo owned by A');

reset role;
select results_eq($$select title from public.todos where owner_id = '00000000-0000-0000-0000-00000000000a'$$, array['A todo'], 'A''s todo is unchanged');

set local role anon;
select throws_ok('select id from public.todos', '42501', null, 'anonymous role has no access');

select * from finish();
rollback;
