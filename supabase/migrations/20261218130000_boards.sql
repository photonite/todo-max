-- A person's own boards. The default board is not a row: it is where a todo is when it has no row in todo_boards,
-- and its name, color and sort are kept on board_preferences, so nothing has to be created for anyone.
create table public.boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name, E' \t\n\r')) between 1 and 40),
  color text not null check (color in ('yellow', 'pink', 'blue', 'green', 'orange', 'lilac')),
  sort text not null default 'newest' check (sort in ('newest', 'oldest', 'due', 'title', 'custom')),
  position double precision not null,
  created_at timestamptz not null default now()
);

create unique index boards_one_name on public.boards (user_id, lower(btrim(name, E' \t\n\r')));
create index boards_user_position_idx on public.boards (user_id, position);

-- Eleven of their own besides the default, so twelve in all.
create function public.limit_boards() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.boards where user_id = new.user_id) >= 11 then
    raise exception 'too many boards' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger boards_limit before insert on public.boards for each row execute function public.limit_boards();

alter table public.board_preferences
  add column default_name text check (char_length(btrim(default_name, E' \t\n\r')) between 1 and 40),
  add column default_color text check (default_color in ('yellow', 'pink', 'blue', 'green', 'orange', 'lilac'));

-- Which board a todo is on for a person. No row means the default board, so deleting a board puts its todos there.
create table public.todo_boards (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  todo_id uuid not null references public.todos (id) on delete cascade,
  board_id uuid not null references public.boards (id) on delete cascade,
  primary key (user_id, todo_id)
);
create index todo_boards_board_idx on public.todo_boards (board_id);
create index todo_boards_todo_idx on public.todo_boards (todo_id);

revoke all on public.boards, public.todo_boards from anon, authenticated;
grant select, insert, update, delete on public.boards, public.todo_boards to authenticated;
-- A board's owner is who made it and its sort, name, color and place are all that changes.
revoke update on public.boards from authenticated;
grant update (name, color, sort, position) on public.boards to authenticated;
-- Placing a todo is an upsert, which names every column; the policies still say it must be the person's own row.

alter table public.boards enable row level security;
alter table public.todo_boards enable row level security;

create policy "users read their boards" on public.boards
  for select to authenticated using (user_id = (select auth.uid()));
create policy "users add their boards" on public.boards
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "users change their boards" on public.boards
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "users delete their boards" on public.boards
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "users read where their todos are" on public.todo_boards
  for select to authenticated using (user_id = (select auth.uid()));
-- Both subqueries run under the caller's RLS: the todo must be one they can see, the board one of their own.
create policy "users place accessible todos" on public.todo_boards
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.todos t where t.id = todo_id)
    and exists (select 1 from public.boards b where b.id = board_id)
  );
create policy "users move their todos" on public.todo_boards
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.boards b where b.id = board_id)
  );
create policy "users take their todos off a board" on public.todo_boards
  for delete to authenticated using (user_id = (select auth.uid()));
