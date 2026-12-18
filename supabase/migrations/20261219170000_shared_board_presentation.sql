-- Shared order and shared styling of a shared board. Each is off until an owner or admin turns it on, and turning it on starts from
-- the way the person who turned it on sees the board. Turning it off clears the shared values and leaves every personal one as it was.

create function public.set_board_sharing(
  p_board_id uuid, p_share_order boolean default null, p_share_styling boolean default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  b public.boards%rowtype;
begin
  select * into b from public.boards where id = p_board_id and is_shared for no key update;
  if not found or coalesce(private.board_role(p_board_id), '') not in ('owner', 'admin') then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_share_order is true and not b.share_order then
    update public.board_cards c set
      shared_pinned = exists (select 1 from public.todo_pins p where p.user_id = auth.uid() and p.todo_id = c.todo_id),
      shared_position = (select position from public.todo_positions s where s.user_id = auth.uid() and s.todo_id = c.todo_id)
    where c.board_id = p_board_id;
  elsif p_share_order is false and b.share_order then
    update public.board_cards set shared_pinned = false, shared_position = null where board_id = p_board_id;
  end if;

  if p_share_styling is true and not b.share_styling then
    update public.board_cards c set
      shared_frame = (select frame from public.todo_frames f where f.user_id = auth.uid() and f.todo_id = c.todo_id),
      shared_size = (select size from public.todo_sizes z where z.user_id = auth.uid() and z.todo_id = c.todo_id)
    where c.board_id = p_board_id;
  elsif p_share_styling is false and b.share_styling then
    update public.board_cards set shared_frame = null, shared_size = null where board_id = p_board_id;
  end if;

  update public.boards set
    share_order = coalesce(p_share_order, share_order),
    share_styling = coalesce(p_share_styling, share_styling)
  where id = p_board_id;
end;
$$;

-- Any member of a shared board may change what the board shares, as long as the option is on and the card is on the board.
create function private.shared_card_guard(p_board_id uuid, p_todo_id uuid, p_what text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.board_role(p_board_id) is null
    or not exists (select 1 from public.boards where id = p_board_id and is_shared
      and case p_what when 'order' then share_order else share_styling end)
    or (p_todo_id is not null and not exists (select 1 from public.board_cards where board_id = p_board_id and todo_id = p_todo_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

create function public.set_shared_pin(p_board_id uuid, p_todo_id uuid, p_pinned boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.shared_card_guard(p_board_id, p_todo_id, 'order');
  update public.board_cards set
    shared_pinned = p_pinned,
    shared_position = case when p_pinned then coalesce((select max(shared_position) from public.board_cards where board_id = p_board_id), 0) + 1024 else null end
  where board_id = p_board_id and todo_id = p_todo_id;
end;
$$;

-- The common arrangement, pinned cards first. `p_change_id` is a card dropped across the pinned line, which is pinned or unpinned by it.
create function public.arrange_shared_cards(
  p_board_id uuid, p_ids uuid[], p_change_id uuid default null, p_change_pinned boolean default null
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.shared_card_guard(p_board_id, null, 'order');
  if coalesce(array_length(p_ids, 1), 0) = 0 or array_length(p_ids, 1) > 2000
    or (select count(distinct id) from unnest(p_ids) id) <> array_length(p_ids, 1)
    or exists (select 1 from unnest(p_ids) id where not exists (select 1 from public.board_cards where board_id = p_board_id and todo_id = id)) then
    raise exception 'invalid order' using errcode = '22023';
  end if;
  if p_change_id is not null then
    if not p_change_id = any (p_ids) or p_change_pinned is null then raise exception 'invalid order' using errcode = '22023'; end if;
    update public.board_cards set shared_pinned = p_change_pinned where board_id = p_board_id and todo_id = p_change_id;
  end if;
  update public.board_cards c set shared_position = o.n * 1024
  from (
    select u.id, row_number() over (order by k.shared_pinned desc, u.ord) as n
    from unnest(p_ids) with ordinality as u(id, ord)
    join public.board_cards k on k.board_id = p_board_id and k.todo_id = u.id
  ) o
  where c.board_id = p_board_id and c.todo_id = o.id;
end;
$$;

create function public.set_shared_frame(p_board_id uuid, p_todo_id uuid, p_frame text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.shared_card_guard(p_board_id, p_todo_id, 'styling');
  update public.board_cards set shared_frame = p_frame where board_id = p_board_id and todo_id = p_todo_id;
end;
$$;

create function public.set_shared_size(p_board_id uuid, p_todo_id uuid, p_size text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.shared_card_guard(p_board_id, p_todo_id, 'styling');
  update public.board_cards set shared_size = p_size where board_id = p_board_id and todo_id = p_todo_id;
end;
$$;

revoke all on function private.shared_card_guard(uuid, uuid, text) from public, anon, authenticated;
revoke all on function public.set_board_sharing(uuid, boolean, boolean), public.set_shared_pin(uuid, uuid, boolean),
  public.arrange_shared_cards(uuid, uuid[], uuid, boolean), public.set_shared_frame(uuid, uuid, text),
  public.set_shared_size(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.set_board_sharing(uuid, boolean, boolean), public.set_shared_pin(uuid, uuid, boolean),
  public.arrange_shared_cards(uuid, uuid[], uuid, boolean), public.set_shared_frame(uuid, uuid, text),
  public.set_shared_size(uuid, uuid, text) to authenticated;
