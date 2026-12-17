-- How big a todo's note is on a person's own board. No row is the normal size.
create table public.todo_sizes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  todo_id uuid not null references public.todos (id) on delete cascade,
  size text not null check (size in ('small', 'large')),
  primary key (user_id, todo_id)
);

create index todo_sizes_todo_idx on public.todo_sizes (todo_id);

revoke all on public.todo_sizes from anon, authenticated;
grant select, insert, update, delete on public.todo_sizes to authenticated;

alter table public.todo_sizes enable row level security;

create policy "users read their note sizes" on public.todo_sizes
  for select to authenticated using (user_id = (select auth.uid()));
-- The subquery runs under the caller's RLS on todos, so it only finds todos they can access.
create policy "users size accessible todos" on public.todo_sizes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.todos t where t.id = todo_id)
  );
create policy "users change their note sizes" on public.todo_sizes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.todos t where t.id = todo_id)
  );
create policy "users remove their note sizes" on public.todo_sizes
  for delete to authenticated using (user_id = (select auth.uid()));
