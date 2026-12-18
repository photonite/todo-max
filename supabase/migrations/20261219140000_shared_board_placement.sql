create function public.add_board_card(p_board_id uuid, p_todo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id and is_shared for no key update;
  if not found or private.board_role(p_board_id) is null
    or not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if exists (select 1 from public.todos where id = p_todo_id and parent_id is not null) then
    raise exception 'subtasks follow their parent' using errcode = '23514';
  end if;
  insert into public.board_cards (board_id, todo_id)
  values (p_board_id, p_todo_id) on conflict do nothing;
end;
$$;

create function public.remove_board_card(p_board_id uuid, p_todo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  role text;
begin
  perform 1 from public.boards where id = p_board_id and is_shared for no key update;
  role := private.board_role(p_board_id);
  if not found or role is null or (
    role not in ('owner', 'admin')
    and not exists (select 1 from public.todos where id = p_todo_id and owner_id = auth.uid())
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.board_cards where board_id = p_board_id and todo_id = p_todo_id;
  if not found then raise exception 'card is not on board' using errcode = 'P0002'; end if;
end;
$$;

revoke all on function public.add_board_card(uuid, uuid), public.remove_board_card(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.add_board_card(uuid, uuid), public.remove_board_card(uuid, uuid)
  to authenticated;

create function private.can_delete_todo(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.owns_todo(p_todo_id) or (
    private.manages_todo(p_todo_id) and not exists (
      select 1 from private.lineage(p_todo_id) l
      join public.board_cards c on c.todo_id = l.id
      join public.boards b on b.id = c.board_id and b.is_shared
    )
  );
$$;
revoke all on function private.can_delete_todo(uuid) from public, anon, authenticated;
grant execute on function private.can_delete_todo(uuid) to authenticated;

drop policy "managers delete todos" on public.todos;
create policy "owners and personal managers delete todos" on public.todos
  for delete to authenticated using (private.can_delete_todo(id));
grant select, insert, update on public.board_member_sorts to authenticated;
create policy "participants read their board sort" on public.board_member_sorts
  for select to authenticated using (user_id = (select auth.uid()) and private.board_role(board_id) is not null);
create policy "participants set their board sort" on public.board_member_sorts
  for insert to authenticated with check (user_id = (select auth.uid()) and private.board_role(board_id) is not null);
create policy "participants change their board sort" on public.board_member_sorts
  for update to authenticated using (user_id = (select auth.uid()) and private.board_role(board_id) is not null)
  with check (user_id = (select auth.uid()) and private.board_role(board_id) is not null);

create function public.create_board_card(
  p_board_id uuid, p_title text, p_description text, p_due_date date,
  p_color text, p_paper text, p_kind text, p_frame text
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  tid uuid;
begin
  perform 1 from public.boards where id = p_board_id and is_shared for no key update;
  if not found or private.board_role(p_board_id) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.todos (owner_id, title, description, due_date, color, paper, kind)
  values (auth.uid(), p_title, p_description, p_due_date, p_color, p_paper, p_kind)
  returning id into tid;
  if p_frame is not null then
    insert into public.todo_frames (user_id, todo_id, frame) values (auth.uid(), tid, p_frame);
  end if;
  insert into public.board_cards (board_id, todo_id) values (p_board_id, tid);
  return tid;
end;
$$;
revoke all on function public.create_board_card(uuid, text, text, date, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.create_board_card(uuid, text, text, date, text, text, text, text)
  to authenticated;

