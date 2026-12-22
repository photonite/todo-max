-- Deleting a personal board puts the cards that were only on it on Focus, but only the ones the person can still see: a leftover
-- placement of a card they have lost access to cannot go on Focus, and one of them must not stop the board being deleted.
create or replace function public.delete_board(p_board_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id and user_id = auth.uid() and not is_shared for update;
  if not found then raise exception 'not allowed' using errcode = '42501'; end if;
  insert into public.todo_focus (user_id, todo_id)
  select tb.user_id, tb.todo_id from public.todo_boards tb
  join public.todos t on t.id = tb.todo_id
  where tb.user_id = auth.uid() and tb.board_id = p_board_id
    and not exists (select 1 from public.todo_boards o where o.user_id = tb.user_id and o.todo_id = tb.todo_id and o.board_id <> p_board_id)
  on conflict do nothing;
  delete from public.boards where id = p_board_id and user_id = auth.uid();
end;
$$;
