create table public.todos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title, E' \t\n\r')) between 1 and 200),
  description text check (char_length(description) <= 2000),
  due_date date,
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index todos_owner_created_idx on public.todos (owner_id, created_at desc);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger todos_set_updated_at
  before update on public.todos
  for each row execute function public.set_updated_at();

create table public.todo_pins (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  todo_id uuid not null references public.todos (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, todo_id)
);

create index todo_pins_todo_idx on public.todo_pins (todo_id);

revoke all on public.todos, public.todo_pins from anon, authenticated;
grant select, insert, update, delete on public.todos to authenticated;
grant select, insert, delete on public.todo_pins to authenticated;

alter table public.todos enable row level security;

create policy "owners read their todos" on public.todos
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "owners create their todos" on public.todos
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "owners update their todos" on public.todos
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "owners delete their todos" on public.todos
  for delete to authenticated using (owner_id = (select auth.uid()));

alter table public.todo_pins enable row level security;

create policy "users read their pins" on public.todo_pins
  for select to authenticated using (user_id = (select auth.uid()));
-- The subquery runs under the caller's RLS on todos, so it only finds todos they can access.
create policy "users pin accessible todos" on public.todo_pins
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.todos t where t.id = todo_id)
  );
create policy "users remove their pins" on public.todo_pins
  for delete to authenticated using (user_id = (select auth.uid()));
