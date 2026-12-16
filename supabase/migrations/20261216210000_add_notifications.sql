create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in (
    'accepted', 'invite_declined', 'started', 'done_by_recipient', 'reopened_by_recipient',
    'done_by_owner', 'reopened_by_owner', 'revoked', 'deleted'
  )),
  todo_id uuid references public.todos (id) on delete set null,
  share_id uuid references public.todo_shares (id) on delete set null,
  -- Snapshots, so a notification stays readable after a rename, revoke or delete.
  actor_name text not null,
  todo_title text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  -- Null means this notification has no email.
  email_due_at timestamptz,
  email_sent_at timestamptz,
  email_dropped_at timestamptz,
  email_attempts integer not null default 0
);

create index notifications_user_idx on public.notifications (user_id, id desc);
create index notifications_todo_idx on public.notifications (todo_id);
create index notifications_share_idx on public.notifications (share_id);
create index notifications_email_due_idx on public.notifications (email_due_at)
  where email_due_at is not null and email_sent_at is null and email_dropped_at is null;

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

alter table public.notifications enable row level security;
create policy "users read their notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
create policy "users mark their notifications read" on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

alter publication supabase_realtime add table public.notifications;

create function private.notify(
  p_user uuid, p_kind text, p_todo_id uuid, p_share_id uuid, p_title text, p_email boolean
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- No actor means a system operation (such as an account deletion cascade).
  if auth.uid() is null or p_user is null or p_user = auth.uid() then return; end if;
  insert into public.notifications (user_id, kind, todo_id, share_id, actor_name, todo_title, email_due_at)
  values (
    p_user, p_kind, p_todo_id, p_share_id,
    coalesce((select display_name from public.profiles where id = auth.uid()), 'Someone'),
    p_title,
    case when p_email then now() + interval '2 minutes' end
  );
end;
$$;

create function private.notify_share_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t public.todos;
begin
  select * into t from public.todos where id = new.todo_id;
  if not found then return null; end if;

  if old.recipient_id is null and new.recipient_id is not null then
    perform private.notify(t.owner_id, 'accepted', t.id, new.id, t.title, false);
  elsif old.declined_at is null and new.declined_at is not null then
    perform private.notify(t.owner_id, 'invite_declined', t.id, new.id, t.title, true);
  elsif old.revoked_at is null and new.revoked_at is not null and new.recipient_id is not null then
    perform private.notify(new.recipient_id, 'revoked', t.id, new.id, t.title, false);
  end if;
  return null;
end;
$$;

create trigger todo_shares_notify
  after update on public.todo_shares
  for each row execute function private.notify_share_change();

create function private.notify_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  s public.todo_shares;
  by_owner boolean := auth.uid() is not distinct from new.owner_id;
begin
  -- A revoke ends the share before it resets the status, so it finds nothing here.
  select * into s from public.todo_shares
    where todo_id = new.id and revoked_at is null and recipient_id is not null;
  if not found then return null; end if;

  if old.status = 'accepted' and new.status = 'in_progress' then
    perform private.notify(new.owner_id, 'started', new.id, s.id, new.title, false);
  elsif new.status = 'done' then
    if by_owner then
      perform private.notify(s.recipient_id, 'done_by_owner', new.id, s.id, new.title, false);
    else
      perform private.notify(new.owner_id, 'done_by_recipient', new.id, s.id, new.title, true);
    end if;
  elsif old.status = 'done' and new.status = 'accepted' then
    if by_owner then
      perform private.notify(s.recipient_id, 'reopened_by_owner', new.id, s.id, new.title, true);
    else
      perform private.notify(new.owner_id, 'reopened_by_recipient', new.id, s.id, new.title, false);
    end if;
  end if;
  -- open -> accepted is reported by the share trigger.
  return null;
end;
$$;

create trigger todos_notify_status
  after update of status on public.todos
  for each row when (old.status is distinct from new.status)
  execute function private.notify_status_change();

create function private.notify_todo_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  recipient uuid;
begin
  select recipient_id into recipient from public.todo_shares
    where todo_id = old.id and revoked_at is null and recipient_id is not null;
  if found then
    perform private.notify(recipient, 'deleted', null, null, old.title, false);
  end if;
  return old;
end;
$$;

create trigger todos_notify_delete
  before delete on public.todos
  for each row execute function private.notify_todo_delete();

revoke all on function private.notify(uuid, text, uuid, uuid, text, boolean),
  private.notify_share_change(), private.notify_status_change(), private.notify_todo_delete() from public;

-- Email outbox, for the sender only.
create function public.claim_due_emails(p_limit integer default 20)
returns table (id bigint, kind text, actor_name text, todo_title text, email text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  due bigint[];
begin
  select array_agg(d.id) into due from (
    select n.id from public.notifications n
    where n.email_due_at <= now()
      and n.email_sent_at is null and n.email_dropped_at is null and n.email_attempts < 5
    order by n.id
    limit p_limit
    for update skip locked
  ) d;
  if due is null then return; end if;

  -- Drop whatever stopped being true while it waited.
  update public.notifications n set email_dropped_at = now()
  where n.id = any (due) and (
    n.read_at is not null
    or n.todo_id is null
    or exists (
      select 1 from public.notifications newer
      where newer.todo_id = n.todo_id and newer.user_id = n.user_id and newer.id > n.id
    )
    or not exists (select 1 from public.todo_shares s where s.id = n.share_id and s.revoked_at is null)
    or exists (
      select 1 from public.todos t
      where t.id = n.todo_id and (
        (n.kind = 'done_by_recipient' and t.status <> 'done')
        or (n.kind = 'reopened_by_owner' and t.status = 'done')
      )
    )
    or not exists (
      select 1 from auth.users u
      where u.id = n.user_id and u.email is not null and u.email_confirmed_at is not null
    )
  );

  return query
    update public.notifications n
    set email_attempts = n.email_attempts + 1, email_due_at = now() + interval '5 minutes'
    from auth.users u
    where n.id = any (due) and n.email_dropped_at is null and u.id = n.user_id
    returning n.id, n.kind, n.actor_name, n.todo_title, u.email::text;
end;
$$;

create function public.mark_email_sent(p_id bigint) returns void
language sql security definer set search_path = '' as $$
  update public.notifications set email_sent_at = now() where id = p_id;
$$;

create function public.mark_email_failed(p_id bigint) returns void
language sql security definer set search_path = '' as $$
  update public.notifications set email_due_at = now() + interval '1 minute'
  where id = p_id and email_sent_at is null;
$$;

revoke all on function public.claim_due_emails(integer), public.mark_email_sent(bigint), public.mark_email_failed(bigint)
  from public, anon, authenticated;
grant execute on function public.claim_due_emails(integer), public.mark_email_sent(bigint), public.mark_email_failed(bigint)
  to service_role;
