-- Pinning a card on a shared board for everyone is news on the card, like any other change to it.
alter table public.todo_activity drop constraint todo_activity_kind_check;
alter table public.todo_activity add constraint todo_activity_kind_check check (kind in (
  'created', 'renamed', 'due_date', 'description',
  'started', 'done', 'reopened', 'undone',
  'accepted', 'joined', 'left', 'removed',
  'invited', 'withdrew', 'declined',
  'link_on', 'link_replaced', 'link_off',
  'comment_edited', 'comment_deleted',
  'subtask_added', 'subtask_done', 'subtask_reopened', 'subtask_deleted',
  'assigned', 'unassigned', 'attached', 'detached',
  'kind_changed', 'pinned', 'unpinned'
));

create or replace function public.set_shared_pin(p_board_id uuid, p_todo_id uuid, p_pinned boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  was boolean;
begin
  perform private.shared_card_guard(p_board_id, p_todo_id, 'order');
  select shared_pinned into was from public.board_cards where board_id = p_board_id and todo_id = p_todo_id;
  update public.board_cards set
    shared_pinned = p_pinned,
    shared_position = case when p_pinned then coalesce((select max(shared_position) from public.board_cards where board_id = p_board_id), 0) + 1024 else null end
  where board_id = p_board_id and todo_id = p_todo_id;
  if was is distinct from p_pinned then
    perform private.log_activity(p_todo_id, case when p_pinned then 'pinned' else 'unpinned' end);
  end if;
end;
$$;

create or replace function public.arrange_shared_cards(
  p_board_id uuid, p_ids uuid[], p_change_id uuid default null, p_change_pinned boolean default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  was boolean;
begin
  perform private.shared_card_guard(p_board_id, null, 'order');
  if coalesce(array_length(p_ids, 1), 0) = 0 or array_length(p_ids, 1) > 2000
    or (select count(distinct id) from unnest(p_ids) id) <> array_length(p_ids, 1)
    or exists (select 1 from unnest(p_ids) id where not exists (select 1 from public.board_cards where board_id = p_board_id and todo_id = id)) then
    raise exception 'invalid order' using errcode = '22023';
  end if;
  if p_change_id is not null then
    if not p_change_id = any (p_ids) or p_change_pinned is null then raise exception 'invalid order' using errcode = '22023'; end if;
    select shared_pinned into was from public.board_cards where board_id = p_board_id and todo_id = p_change_id;
    update public.board_cards set shared_pinned = p_change_pinned where board_id = p_board_id and todo_id = p_change_id;
    if was is distinct from p_change_pinned then
      perform private.log_activity(p_change_id, case when p_change_pinned then 'pinned' else 'unpinned' end);
    end if;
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
