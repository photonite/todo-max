-- A frame a person draws around a todo's note, for themselves only.
create table public.todo_frames (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  todo_id uuid not null references public.todos (id) on delete cascade,
  frame text not null check (frame in ('marker', 'dashed', 'tape', 'double')),
  primary key (user_id, todo_id)
);

create index todo_frames_todo_idx on public.todo_frames (todo_id);

revoke all on public.todo_frames from anon, authenticated;
grant select, insert, update, delete on public.todo_frames to authenticated;

alter table public.todo_frames enable row level security;

create policy "users read their frames" on public.todo_frames
  for select to authenticated using (user_id = (select auth.uid()));
-- The subquery runs under the caller's RLS on todos, so it only finds todos they can access.
create policy "users frame accessible todos" on public.todo_frames
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.todos t where t.id = todo_id)
  );
create policy "users change their frames" on public.todo_frames
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.todos t where t.id = todo_id)
  );
create policy "users remove their frames" on public.todo_frames
  for delete to authenticated using (user_id = (select auth.uid()));
