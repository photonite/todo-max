-- Clients cannot read a card's parent, so whether it is a subtask is asked here. A card the person cannot see is skipped either way.
create function private.is_subtask(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.todos where id = p_todo_id and parent_id is not null);
$$;
revoke all on function private.is_subtask(uuid) from public, anon, authenticated;
grant execute on function private.is_subtask(uuid) to authenticated;

-- Take many cards off one place and put them on another, in one call. A place is 'focus', a board id (personal or shared), or
-- null for none. Each card is tried on its own: one the person may not move is reported as skipped and the others still go.
-- took_off and put_on say what changed, so an undo puts back exactly that.
create function public.place_cards(p_todo_ids uuid[], p_from text, p_to text)
returns table (todo_id uuid, outcome text, took_off boolean, put_on boolean)
language plpgsql security invoker set search_path = '' as $$
declare
  tid uuid;
  from_shared boolean := false;
  to_shared boolean := false;
  n int;
begin
  -- A member cannot read a shared board's row, so a board they cannot read but have a role on is shared.
  if p_from is not distinct from p_to then raise exception 'nothing to do' using errcode = '22023'; end if;
  if coalesce(array_length(p_todo_ids, 1), 0) > 200 then raise exception 'too many cards' using errcode = '22023'; end if;
  if p_from is not null and p_from <> 'focus' then
    select b.is_shared into from_shared from public.boards b where b.id = p_from::uuid;
    if not found then
      from_shared := private.board_role(p_from::uuid) is not null;
      if not from_shared then raise exception 'not allowed' using errcode = '42501'; end if;
    end if;
  end if;
  if p_to is not null and p_to <> 'focus' then
    select b.is_shared into to_shared from public.boards b where b.id = p_to::uuid;
    if not found then
      to_shared := private.board_role(p_to::uuid) is not null;
      if not to_shared then raise exception 'not allowed' using errcode = '42501'; end if;
    end if;
  end if;

  foreach tid in array p_todo_ids loop
    todo_id := tid;
    took_off := false;
    put_on := false;
    begin
      -- A subtask follows its parent's boards, as on the card's own screen.
      if private.is_subtask(tid) then
        raise exception 'subtasks follow their parent' using errcode = '23514';
      end if;
      if p_from = 'focus' then
        delete from public.todo_focus f where f.user_id = auth.uid() and f.todo_id = tid;
        get diagnostics n = row_count; took_off := n > 0;
      elsif p_from is not null and from_shared then
        if exists (select 1 from public.board_cards c where c.board_id = p_from::uuid and c.todo_id = tid) then
          perform public.remove_board_card(p_from::uuid, tid);
          took_off := true;
        end if;
      elsif p_from is not null then
        delete from public.todo_boards b where b.user_id = auth.uid() and b.todo_id = tid and b.board_id = p_from::uuid;
        get diagnostics n = row_count; took_off := n > 0;
      end if;

      if p_to = 'focus' then
        insert into public.todo_focus (user_id, todo_id) values (auth.uid(), tid) on conflict do nothing;
        get diagnostics n = row_count; put_on := n > 0;
      elsif p_to is not null and to_shared then
        if not exists (select 1 from public.board_cards c where c.board_id = p_to::uuid and c.todo_id = tid) then
          perform public.add_board_card(p_to::uuid, tid);
          put_on := true;
        end if;
      elsif p_to is not null then
        insert into public.todo_boards (user_id, todo_id, board_id) values (auth.uid(), tid, p_to::uuid) on conflict do nothing;
        get diagnostics n = row_count; put_on := n > 0;
      end if;
      outcome := case when took_off or put_on then 'done' else 'already' end;
    exception
      -- Not theirs to move (row security or a board role), or a subtask that follows its parent. Any other error fails the call.
      when insufficient_privilege or check_violation then
        outcome := 'skipped'; took_off := false; put_on := false;
    end;
    return next;
  end loop;
end;
$$;
revoke all on function public.place_cards(uuid[], text, text) from public, anon, authenticated;
grant execute on function public.place_cards(uuid[], text, text) to authenticated;
