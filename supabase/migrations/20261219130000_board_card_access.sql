grant select on public.board_cards to authenticated;
create policy "participants read board cards" on public.board_cards
  for select to authenticated using (private.board_role(board_id) is not null);

create table public.board_access_events (
  user_id uuid primary key references auth.users (id) on delete cascade,
  updated_at timestamptz not null default clock_timestamp()
);
alter table public.board_access_events enable row level security;
revoke all on public.board_access_events from public, anon, authenticated;
grant select on public.board_access_events to authenticated;
create policy "users read their own board events" on public.board_access_events
  for select to authenticated using (user_id = (select auth.uid()));
alter publication supabase_realtime add table public.board_access_events;

create function private.signal_board_users(p_board_id uuid, p_extra_user uuid default null) returns void
language sql security definer set search_path = '' as $$
  insert into public.board_access_events (user_id, updated_at)
  select person.user_id, clock_timestamp()
  from (
    select user_id from public.boards where id = p_board_id
    union
    select user_id from public.board_members where board_id = p_board_id and ended_at is null
    union
    select p_extra_user where p_extra_user is not null
  ) person
  join auth.users u on u.id = person.user_id
  on conflict (user_id) do update set updated_at = excluded.updated_at;
$$;

create function private.signal_board_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'board_members' then
    if tg_op = 'DELETE' then
      perform private.signal_board_users(old.board_id, old.user_id);
    else
      perform private.signal_board_users(new.board_id, new.user_id);
    end if;
  elsif tg_op = 'DELETE' then
    perform private.signal_board_users(old.board_id);
  else
    perform private.signal_board_users(new.board_id);
  end if;
  return null;
end;
$$;

create trigger board_members_signal after insert or update or delete on public.board_members
  for each row execute function private.signal_board_change();
create trigger board_cards_signal after insert or update or delete on public.board_cards
  for each row execute function private.signal_board_change();
revoke all on function private.signal_board_users(uuid, uuid), private.signal_board_change() from public, anon, authenticated;

create function private.is_direct_recipient(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
    and not exists (select 1 from public.todos where id = p_todo_id and owner_id = auth.uid())
    and exists (select 1 from private.people_on(p_todo_id) p where p = auth.uid());
$$;

create function private.has_board_access(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and exists (
    select 1 from private.lineage(p_todo_id) l
    join public.board_cards c on c.todo_id = l.id
    where private.board_role(c.board_id) is not null
  );
$$;

create or replace function private.is_recipient(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_direct_recipient(p_todo_id)
    or (not private.owns_todo(p_todo_id) and private.has_board_access(p_todo_id));
$$;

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
  );
$$;

revoke all on function private.is_direct_recipient(uuid), private.has_board_access(uuid) from public, anon, authenticated;

create or replace function public.todo_overview()
returns table (todo_id uuid, parent_id uuid, people uuid[], manages boolean)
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
    array(select p from private.people_on(t.id) p),
    private.manages_todo(t.id)
  from visible v join public.todos t on t.id = v.id;
$$;

create or replace function private.guard_todo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  allowed boolean;
begin
  if tg_op = 'INSERT' then
    new.status := case when new.kind = 'note' then null else coalesce(new.status, 'open') end;
    if new.status is not null and new.status not in ('open', 'done') then
      raise exception 'invalid initial status %', new.status using errcode = '23514';
    end if;
    new.description_version := 0;
    return new;
  end if;

  if new.owner_id is distinct from old.owner_id and coalesce(current_setting('todo_max.handover', true), '') <> 'on' then
    raise exception 'the owner of a todo cannot be changed' using errcode = '42501';
  end if;
  if new.parent_id is distinct from old.parent_id then
    raise exception 'a todo cannot be moved' using errcode = '42501';
  end if;
  if new.kind is distinct from old.kind and coalesce(current_setting('todo_max.kind_change', true), '') <> 'on' then
    raise exception 'the kind of a card changes through set_card_kind' using errcode = '42501';
  end if;
  if new.parent_id is not null and pg_trigger_depth() = 1
     and (new.color, new.paper) is distinct from (old.color, old.paper) then
    raise exception 'a subtask has the color and paper of its todo' using errcode = '42501';
  end if;
  new.description_version := old.description_version
    + case when new.description is distinct from old.description then 1 else 0 end;

  if new.kind = old.kind and new.status is distinct from old.status and not private.is_undo(new.id) then
    if new.parent_id is not null then
      allowed := new.status in ('open', 'in_progress', 'done');
    elsif not exists (select 1 from public.todo_members where todo_id = new.id and ended_at is null) then
      allowed := new.status = 'done' or (new.status = 'open' and old.status <> 'open')
        or (old.status = 'open' and new.status = 'in_progress' and private.has_board_access(new.id));
    else
      allowed := case
        when old.status = 'open' and new.status = 'accepted' then true
        when old.status = 'accepted' and new.status = 'in_progress' then
          exists (select 1 from public.todo_members where todo_id = new.id and user_id = auth.uid() and ended_at is null)
          or exists (select 1 from public.todo_assignees where todo_id = new.id and user_id = auth.uid())
          or private.has_board_access(new.id)
        when old.status in ('accepted', 'in_progress') and new.status = 'done' then true
        when old.status = 'done' and new.status = 'accepted' then true
        else false
      end;
    end if;
    if not allowed then
      raise exception 'invalid status change from % to %', old.status, new.status using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.get_share_preview(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  hash text := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  i public.todo_invites;
  l public.todo_links;
  t public.todos;
  sender text;
  email text;
begin
  select * into i from public.todo_invites where token_hash = hash and revoked_at is null;
  if found then
    select * into t from public.todos where id = i.todo_id;
  else
    select * into l from public.todo_links where token_hash = hash and revoked_at is null;
    if not found then return jsonb_build_object('state', 'unavailable'); end if;
    select * into t from public.todos where id = l.todo_id;
  end if;
  if t.owner_id = auth.uid() then return jsonb_build_object('state', 'owner', 'title', t.title); end if;
  if i.id is not null then
    if i.accepted_at is not null then
      if i.accepted_by = auth.uid() and private.is_direct_recipient(t.id) then
        return jsonb_build_object('state', 'accepted_by_you', 'title', t.title);
      end if;
      return jsonb_build_object('state', 'unavailable');
    end if;
    if auth.uid() is null then return jsonb_build_object('state', 'invite_signed_out'); end if;
    select u.email into email from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
    if email is null or private.canonical_email(email) <> private.canonical_email(i.invited_email) then
      return jsonb_build_object('state', 'invite_wrong_account', 'masked_email',
        left(i.invited_email, 1) || '***@' || split_part(i.invited_email, '@', 2));
    end if;
    if i.declined_at is not null then return jsonb_build_object('state', 'declined'); end if;
  end if;
  if private.is_direct_recipient(t.id) then
    return jsonb_build_object('state', 'accepted_by_you', 'title', t.title);
  end if;
  if l.id is not null then
    if private.removed_from(t.id) then return jsonb_build_object('state', 'unavailable'); end if;
    if exists (select 1 from private.link_declines where link_id = l.id and user_id = auth.uid()) then
      return jsonb_build_object('state', 'declined');
    end if;
  end if;
  select display_name into sender from public.profiles where id = t.owner_id;
  if auth.uid() is null then
    return jsonb_build_object('state', 'available', 'title', t.title, 'sender', coalesce(sender, 'Someone'));
  end if;
  return jsonb_build_object('state', 'available', 'title', t.title, 'sender', coalesce(sender, 'Someone'),
    'description', t.description, 'due_date', t.due_date);
end;
$$;

create or replace function public.accept_share(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  hash text := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  tid uuid;
  i public.todo_invites;
  l public.todo_links;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select todo_id into tid from public.todo_invites where token_hash = hash;
  if tid is null then
    select todo_id into tid from public.todo_links where token_hash = hash;
    if tid is null then return false; end if;
  end if;
  perform 1 from public.todos where id = tid for no key update;
  if private.owns_todo(tid) then return false; end if;
  select * into i from public.todo_invites where token_hash = hash and revoked_at is null;
  if found then
    if i.accepted_at is not null then return i.accepted_by = auth.uid() and private.is_direct_recipient(tid); end if;
    if i.declined_at is not null or not exists (
      select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null
        and private.canonical_email(email) = private.canonical_email(i.invited_email)
    ) then return false; end if;
    if private.is_direct_recipient(tid) then return true; end if;
    update public.todo_invites set accepted_by = auth.uid(), accepted_at = now() where id = i.id;
  else
    select * into l from public.todo_links where token_hash = hash and revoked_at is null;
    if not found then return false; end if;
    if private.is_direct_recipient(tid) then return true; end if;
    if exists (select 1 from private.link_declines where link_id = l.id and user_id = auth.uid())
      or private.removed_from(tid)
    then return false; end if;
  end if;
  insert into public.todo_members (todo_id, user_id) values (tid, auth.uid())
  on conflict (todo_id, user_id) do update set joined_at = now(), ended_at = null, end_reason = null;
  update public.todos set status = 'accepted' where id = tid and status = 'open' and parent_id is null;
  if i.id is not null then
    perform private.log_activity(tid, 'accepted', p_invite_id => i.id);
  else
    perform private.log_activity(tid, 'joined');
  end if;
  return true;
end;
$$;

create or replace function public.reject_share(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  hash text := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  i public.todo_invites;
  l public.todo_links;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into i from public.todo_invites where token_hash = hash and revoked_at is null for update;
  if found then
    if i.accepted_at is not null or private.owns_todo(i.todo_id) or not exists (
      select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null
        and private.canonical_email(email) = private.canonical_email(i.invited_email)
    ) then return false; end if;
    if i.declined_at is null then
      update public.todo_invites set declined_at = now() where id = i.id;
      perform private.log_activity(i.todo_id, 'declined', p_invite_id => i.id, p_anonymous => true);
    end if;
    return true;
  end if;
  select * into l from public.todo_links where token_hash = hash and revoked_at is null;
  if not found or private.owns_todo(l.todo_id) or private.is_direct_recipient(l.todo_id) then return false; end if;
  insert into private.link_declines (link_id, user_id) values (l.id, auth.uid()) on conflict do nothing;
  return true;
end;
$$;
