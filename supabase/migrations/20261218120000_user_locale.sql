-- The language a person chose. Only they read or change it; emails read it with the service role.
create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  locale text check (locale in ('en', 'es', 'ar'))
);

alter table public.user_settings enable row level security;

create policy "read own settings" on public.user_settings
  for select to authenticated using (user_id = (select auth.uid()));
create policy "add own settings" on public.user_settings
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "change own settings" on public.user_settings
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update on public.user_settings to authenticated;
grant select on public.user_settings to service_role;
