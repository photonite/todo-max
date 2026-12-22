-- The people shown on a todo: those on it, plus the owner and active members of every shared
-- board it, or a todo above it, is on. Worked out when asked, never stored, so a card moved
-- off a board has just its own people again. people_on stays as it is, because notifications,
-- emails, attachments and deletion all read it and board members must not receive those.
create function private.board_people_on(p_todo_id uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select b.user_id
  from private.lineage(p_todo_id) l
  join public.board_cards c on c.todo_id = l.id
  join public.boards b on b.id = c.board_id
  union
  select m.user_id
  from private.lineage(p_todo_id) l
  join public.board_cards c on c.todo_id = l.id
  join public.board_members m on m.board_id = c.board_id and m.ended_at is null;
$$;

create function private.people_shown_on(p_todo_id uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select private.people_on(p_todo_id)
  union
  select private.board_people_on(p_todo_id);
$$;
revoke all on function private.board_people_on(uuid), private.people_shown_on(uuid) from public, anon, authenticated;

-- `board_people` is who is there through a board, so the card can say so.
drop function public.todo_overview();
create function public.todo_overview()
returns table (todo_id uuid, parent_id uuid, people uuid[], manages boolean, board_people uuid[])
language sql stable security definer set search_path = '' as $$
  with mine as (
    select id from public.todos where owner_id = auth.uid()
    union
    select todo_id from public.todo_members where user_id = auth.uid() and ended_at is null
    union
    select todo_id from public.board_cards where private.board_role(board_id) is not null
  ), visible as (
    select distinct s.id from mine cross join lateral private.subtree(mine.id) s
  )
  select t.id,
    case when exists (select 1 from visible v where v.id = t.parent_id) then t.parent_id end,
    array(select p from private.people_shown_on(t.id) p),
    private.manages_todo(t.id),
    array(select p from private.board_people_on(t.id) p)
  from visible v join public.todos t on t.id = v.id;
$$;
revoke all on function public.todo_overview() from public, anon;
grant execute on function public.todo_overview() to authenticated;

create or replace function public.assign_todo(p_todo_id uuid, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id))
     or not exists (select 1 from private.people_shown_on(p_todo_id) p where p = p_user_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.todo_assignees (todo_id, user_id) values (p_todo_id, p_user_id) on conflict do nothing;
  if found then
    perform private.log_activity(p_todo_id, 'assigned', p_subject_id => p_user_id);
    perform private.notify(p_user_id, 'assigned', t.id, t.title, true) from public.todos t where t.id = p_todo_id;
  end if;
end;
$$;

-- Leaving or removal from a todo: nobody keeps an assignment they are no longer shown on,
-- including through a board they are still a member of.
create or replace function private.settle_departure(p_todo_id uuid, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  node record;
  heir uuid;
begin
  select owner_id into heir from public.todos where id = p_todo_id;
  perform set_config('todo_max.handover', 'on', true);
  -- Top down, because owning a todo is itself a way of being on what is under it.
  for node in
    select t.id, t.parent_id from private.subtree(p_todo_id) s join public.todos t on t.id = s.id
    where s.depth > 1 order by s.depth
  loop
    update public.todos set owner_id = heir
    where id = node.id and owner_id = p_user_id
      and p_user_id not in (select private.people_on(node.parent_id));
  end loop;
  perform set_config('todo_max.handover', '', true);

  delete from public.todo_assignees a
  using private.subtree(p_todo_id) s
  where a.todo_id = s.id and a.user_id = p_user_id
    and p_user_id not in (select private.people_shown_on(a.todo_id));
end;
$$;

-- A card leaving a board, or a person leaving it, takes their assignments with it unless they
-- are shown on the card another way. Deferred to the end of the transaction, so moving a card
-- between boards (a removal and an add) is judged by where it ends up.
create function private.clear_card_assignees() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- The todos' own lock, the one assign_todo takes, in id order so two of these cannot deadlock:
  -- an assignment still uncommitted either finishes first and is cleared here, or waits and is refused.
  perform 1 from public.todos t
  where t.id in (select s.id from private.subtree(old.todo_id) s)
  order by t.id for no key update;
  delete from public.todo_assignees a
  using private.subtree(old.todo_id) s
  where a.todo_id = s.id
    and a.user_id not in (select private.people_shown_on(a.todo_id));
  return null;
end;
$$;

create function private.clear_member_assignees() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos t
  where t.id in (select s.id from public.board_cards c cross join lateral private.subtree(c.todo_id) s where c.board_id = old.board_id)
  order by t.id for no key update;
  delete from public.todo_assignees a
  using public.board_cards c, lateral private.subtree(c.todo_id) s
  where c.board_id = old.board_id and a.todo_id = s.id and a.user_id = old.user_id
    and a.user_id not in (select private.people_shown_on(a.todo_id));
  return null;
end;
$$;
revoke all on function private.clear_card_assignees(), private.clear_member_assignees() from public, anon, authenticated;

create constraint trigger board_cards_clear_assignees after delete on public.board_cards
  deferrable initially deferred for each row execute function private.clear_card_assignees();
create constraint trigger board_members_leave_clear_assignees after update of ended_at on public.board_members
  deferrable initially deferred for each row
  when (old.ended_at is null and new.ended_at is not null)
  execute function private.clear_member_assignees();
create constraint trigger board_members_delete_clear_assignees after delete on public.board_members
  deferrable initially deferred for each row
  when (old.ended_at is null)
  execute function private.clear_member_assignees();

-- Everyone shown on a card, or on anything under it, learns of a change to who is on it through a
-- board, the way board participants do. People who are only direct members of the card, or reach it
-- through another board, are not board participants and would otherwise keep a stale list. This
-- only refreshes their screen; it makes nobody a notification recipient.
create function private.signal_card_people(p_todo_ids uuid[]) returns void
language sql security definer set search_path = '' as $$
  insert into public.board_access_events (user_id, updated_at)
  select person.p, clock_timestamp()
  from (
    select distinct pp.p
    from unnest(p_todo_ids) t
    cross join lateral private.subtree(t) s
    cross join lateral private.people_shown_on(s.id) pp(p)
  ) person
  join auth.users u on u.id = person.p
  on conflict (user_id) do update set updated_at = excluded.updated_at;
$$;

create function private.signal_card_people_of_card() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.signal_card_people(array[case when tg_op = 'DELETE' then old.todo_id else new.todo_id end]);
  return null;
end;
$$;

create function private.signal_card_people_of_board() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  board uuid := case when tg_op = 'DELETE' then old.board_id else new.board_id end;
begin
  perform private.signal_card_people(array(select c.todo_id from public.board_cards c where c.board_id = board));
  return null;
end;
$$;
revoke all on function private.signal_card_people(uuid[]), private.signal_card_people_of_card(),
  private.signal_card_people_of_board() from public, anon, authenticated;

create constraint trigger board_cards_signal_people after insert or delete on public.board_cards
  deferrable initially deferred for each row execute function private.signal_card_people_of_card();
create constraint trigger board_members_signal_people after insert or update of ended_at or delete on public.board_members
  deferrable initially deferred for each row execute function private.signal_card_people_of_board();

-- Someone shown on a card is named to everyone who can see the card, not only to people on its boards.
create or replace function private.is_connected(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  with direct as (
    select id as todo_id, owner_id as user_id from public.todos where owner_id in (auth.uid(), p_user_id)
    union all
    select todo_id, user_id from public.todo_members where ended_at is null and user_id in (auth.uid(), p_user_id)
  )
  select exists (
    select 1 from direct a cross join lateral private.lineage(a.todo_id) up
    join direct b on b.todo_id = up.id
    where (a.user_id = auth.uid() and b.user_id = p_user_id)
       or (a.user_id = p_user_id and b.user_id = auth.uid())
  ) or exists (
    select 1 from public.boards b
    where private.board_role(b.id) is not null and (
      b.user_id = p_user_id
      or exists (select 1 from public.board_members m
                 where m.board_id = b.id and m.user_id = p_user_id and m.ended_at is null)
      or exists (select 1 from public.board_cards c
                 cross join lateral private.people_on(c.todo_id) person
                 where c.board_id = b.id and person = p_user_id)
    )
  ) or exists (
    select 1
    from (select b.id from public.boards b where b.user_id = p_user_id
          union
          select m.board_id from public.board_members m where m.user_id = p_user_id and m.ended_at is null) pb
    join public.board_cards c on c.board_id = pb.id
    cross join lateral private.subtree(c.todo_id) s
    where auth.uid() in (select private.people_shown_on(s.id))
  );
$$;
