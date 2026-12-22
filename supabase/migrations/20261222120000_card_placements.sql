-- A card can be on several of a person's boards, and Focus is a placement of its own. A card with no placement is in Unsorted.
alter table public.todo_boards drop constraint todo_boards_pkey, add primary key (user_id, todo_id, board_id);

create table public.todo_focus (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  todo_id uuid not null references public.todos (id) on delete cascade,
  primary key (user_id, todo_id)
);
create index todo_focus_todo_idx on public.todo_focus (todo_id);

revoke all on public.todo_focus from anon, authenticated;
grant select, insert, delete on public.todo_focus to authenticated;
alter table public.todo_focus enable row level security;
create policy "users read what they put on Focus" on public.todo_focus
  for select to authenticated using (user_id = (select auth.uid()));
create policy "users put accessible todos on Focus" on public.todo_focus
  for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.todos t where t.id = todo_id));
create policy "users take their todos off Focus" on public.todo_focus
  for delete to authenticated using (user_id = (select auth.uid()));

-- Keep on Focus what was there: what a person owns or is a direct member of and has not put on a board, except an owner's card
-- that was made on a shared board (it was added to the board within seconds of being made). Subtasks follow their parent, and
-- what a person sees only through a shared board has no placement, so it is in Unsorted.
insert into public.todo_focus (user_id, todo_id)
select t.owner_id, t.id from public.todos t
where t.parent_id is null
  and not exists (select 1 from public.todo_boards b where b.user_id = t.owner_id and b.todo_id = t.id)
  and not exists (select 1 from public.board_cards bc where bc.todo_id = t.id and bc.created_at <= t.created_at + interval '5 seconds')
union
select m.user_id, m.todo_id from public.todo_members m
join public.todos t on t.id = m.todo_id
where m.ended_at is null and t.parent_id is null
  and not exists (select 1 from public.todo_boards b where b.user_id = m.user_id and b.todo_id = m.todo_id)
on conflict (user_id, todo_id) do nothing;
