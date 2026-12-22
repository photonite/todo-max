-- Leaving a shared board can also take the person's own cards off it and leave them with no board, in Unsorted.
create or replace function private.apply_card_choice(p_board_id uuid, p_choice text, p_to_board uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if p_choice = 'delete' then
    -- A card's subtasks, comments and placements go with it through their foreign keys.
    delete from public.todos t where t.owner_id = me and t.parent_id is null
      and exists (select 1 from public.board_cards bc where bc.board_id = p_board_id and bc.todo_id = t.id);
  elsif p_choice in ('unsorted', 'focus', 'board') then
    if p_choice = 'board' and not exists (select 1 from public.boards where id = p_to_board and user_id = me and not is_shared) then
      raise exception 'not allowed' using errcode = '42501';
    end if;
    if p_choice = 'focus' then
      insert into public.todo_focus (user_id, todo_id)
      select me, bc.todo_id from public.board_cards bc join public.todos t on t.id = bc.todo_id
      where bc.board_id = p_board_id and t.owner_id = me on conflict do nothing;
    elsif p_choice = 'board' then
      insert into public.todo_boards (user_id, todo_id, board_id)
      select me, bc.todo_id, p_to_board from public.board_cards bc join public.todos t on t.id = bc.todo_id
      where bc.board_id = p_board_id and t.owner_id = me on conflict do nothing;
    end if;
    delete from public.board_cards bc using public.todos t
    where bc.board_id = p_board_id and t.id = bc.todo_id and t.owner_id = me;
  end if;
end;
$$;

create or replace function public.leave_board(p_board_id uuid, p_choice text default 'keep', p_to_board uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id for no key update;
  if private.board_role(p_board_id) not in ('member', 'admin') or private.board_role(p_board_id) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_choice not in ('keep', 'unsorted', 'focus', 'board', 'delete') then
    raise exception 'invalid choice' using errcode = '22023';
  end if;
  perform private.apply_card_choice(p_board_id, p_choice, p_to_board);
  update public.board_members set ended_at = now(), end_reason = 'left'
  where board_id = p_board_id and user_id = auth.uid() and ended_at is null;
end;
$$;
