-- Where a todo is on a person's own board when they arrange it by hand. No row means it is not arranged yet.
create table public.todo_positions (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  todo_id uuid not null references public.todos (id) on delete cascade,
  position double precision not null,
  primary key (user_id, todo_id)
);

create index todo_positions_todo_idx on public.todo_positions (todo_id);

-- How a person sorts their board. No row means newest first.
create table public.board_preferences (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  sort text not null check (sort in ('newest', 'oldest', 'due', 'title', 'custom'))
);

revoke all on public.todo_positions, public.board_preferences from anon, authenticated;
grant select, insert, update, delete on public.todo_positions to authenticated;
grant select, insert, update on public.board_preferences to authenticated;

alter table public.todo_positions enable row level security;
alter table public.board_preferences enable row level security;

create policy "users read their positions" on public.todo_positions
  for select to authenticated using (user_id = (select auth.uid()));
-- The subquery runs under the caller's RLS on todos, so it only finds todos they can access.
create policy "users arrange accessible todos" on public.todo_positions
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.todos t where t.id = todo_id)
  );
create policy "users move their positions" on public.todo_positions
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.todos t where t.id = todo_id)
  );
create policy "users remove their positions" on public.todo_positions
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "users read their sort" on public.board_preferences
  for select to authenticated using (user_id = (select auth.uid()));
create policy "users choose their sort" on public.board_preferences
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "users change their sort" on public.board_preferences
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
