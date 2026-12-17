begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'loc-a@example.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'loc-b@example.test');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

select lives_ok($$insert into public.user_settings (locale) values ('es')$$, 'a person saves their language');
select is((select locale from public.user_settings), 'es', 'and reads it back');
select lives_ok($$update public.user_settings set locale = 'ar'$$, 'and changes it');
select throws_ok($$update public.user_settings set locale = 'fr'$$, '23514', null, 'only supported languages are accepted');
select throws_ok($$insert into public.user_settings (user_id, locale) values ('00000000-0000-0000-0000-0000000000b1', 'en')$$, '42501', null, 'nobody saves one for someone else');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}', true);
select is_empty('select * from public.user_settings', 'someone else sees nothing');
update public.user_settings set locale = 'en' where user_id = '00000000-0000-0000-0000-0000000000a1';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
select is((select locale from public.user_settings), 'ar', 'and cannot change it');
select is((select count(*)::int from public.user_settings), 1, 'there is still just the one');

select * from finish();
rollback;
