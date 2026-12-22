-- Leaving or deleting a shared board takes the person's choice for their own cards on it, and applies it with the leave or the delete.
-- keep (leave only): the cards stay on the board. unsorted (delete only): the cards are left with no board.
-- focus / board: the cards are put on the person's Focus or one of their boards and taken off the shared one. delete: the cards are deleted.
create function private.apply_card_choice(p_board_id uuid, p_choice text, p_to_board uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if p_choice = 'delete' then
    -- A card's subtasks, comments and placements go with it through their foreign keys.
    delete from public.todos t where t.owner_id = me and t.parent_id is null
      and exists (select 1 from public.board_cards bc where bc.board_id = p_board_id and bc.todo_id = t.id);
  elsif p_choice in ('focus', 'board') then
    if p_choice = 'board' and not exists (select 1 from public.boards where id = p_to_board and user_id = me and not is_shared) then
      raise exception 'not allowed' using errcode = '42501';
    end if;
    if p_choice = 'focus' then
      insert into public.todo_focus (user_id, todo_id)
      select me, bc.todo_id from public.board_cards bc join public.todos t on t.id = bc.todo_id
      where bc.board_id = p_board_id and t.owner_id = me on conflict do nothing;
    else
      insert into public.todo_boards (user_id, todo_id, board_id)
      select me, bc.todo_id, p_to_board from public.board_cards bc join public.todos t on t.id = bc.todo_id
      where bc.board_id = p_board_id and t.owner_id = me on conflict do nothing;
    end if;
    delete from public.board_cards bc using public.todos t
    where bc.board_id = p_board_id and t.id = bc.todo_id and t.owner_id = me;
  end if;
end;
$$;
revoke all on function private.apply_card_choice(uuid, text, uuid) from public, anon, authenticated;

drop function public.leave_board(uuid);
create function public.leave_board(p_board_id uuid, p_choice text default 'keep', p_to_board uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id for no key update;
  if private.board_role(p_board_id) not in ('member', 'admin') or private.board_role(p_board_id) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_choice not in ('keep', 'focus', 'board', 'delete') then
    raise exception 'invalid choice' using errcode = '22023';
  end if;
  perform private.apply_card_choice(p_board_id, p_choice, p_to_board);
  update public.board_members set ended_at = now(), end_reason = 'left'
  where board_id = p_board_id and user_id = auth.uid() and ended_at is null;
end;
$$;
revoke all on function public.leave_board(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.leave_board(uuid, text, uuid) to authenticated;

drop function public.delete_shared_board(uuid);
create function public.delete_shared_board(p_board_id uuid, p_choice text default 'unsorted', p_to_board uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id and is_shared for update;
  if not found or coalesce(private.board_role(p_board_id), '') not in ('owner', 'admin') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_choice not in ('unsorted', 'focus', 'board', 'delete') then
    raise exception 'invalid choice' using errcode = '22023';
  end if;
  perform private.apply_card_choice(p_board_id, p_choice, p_to_board);
  delete from public.boards where id = p_board_id;
end;
$$;
revoke all on function public.delete_shared_board(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.delete_shared_board(uuid, text, uuid) to authenticated;
