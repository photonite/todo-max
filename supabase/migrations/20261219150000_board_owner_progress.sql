create or replace function private.has_board_access(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and not private.owns_todo(p_todo_id) and exists (
    select 1 from private.lineage(p_todo_id) l
    join public.board_cards c on c.todo_id = l.id
    where private.board_role(c.board_id) is not null
  );
$$;

create function public.get_deletable_cards() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select t.id from public.todos t
  where (private.owns_todo(t.id) or private.is_recipient(t.id))
    and private.can_delete_todo(t.id);
$$;
revoke all on function public.get_deletable_cards() from public, anon, authenticated;
grant execute on function public.get_deletable_cards() to authenticated;
