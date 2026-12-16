-- A todo can have many members. todo_shares (one row per todo, one recipient) is split
-- into members, addressed single-use invites, and one reusable link per todo.

create table public.todo_members (
  todo_id uuid not null references public.todos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  -- Ending a membership is an update, so the person can still read their own row
  -- (that is how their open list hears about it). 'removed' also blocks link joins.
  ended_at timestamptz,
  end_reason text check (end_reason in ('left', 'removed')),
  primary key (todo_id, user_id),
  check ((ended_at is null) = (end_reason is null))
);
create index todo_members_user_idx on public.todo_members (user_id);

create table public.todo_invites (
  id uuid primary key default gen_random_uuid(),
  todo_id uuid not null references public.todos (id) on delete cascade,
  invited_email text not null,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  declined_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index todo_invites_one_pending on public.todo_invites (todo_id, private.canonical_email(invited_email))
  where accepted_at is null and declined_at is null and revoked_at is null;
create index todo_invites_todo_idx on public.todo_invites (todo_id);

create table public.todo_links (
  id uuid primary key default gen_random_uuid(),
  todo_id uuid not null references public.todos (id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index todo_links_one_active on public.todo_links (todo_id) where revoked_at is null;

create table private.link_declines (
  link_id uuid not null references public.todo_links (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (link_id, user_id)
);
alter table private.link_declines enable row level security;
revoke all on private.link_declines from public, anon, authenticated;

-- Move existing shares over. Token hashes are kept, so outstanding URLs keep working.
insert into public.todo_members (todo_id, user_id, joined_at, ended_at, end_reason)
select distinct on (todo_id, recipient_id)
  todo_id, recipient_id, coalesce(accepted_at, created_at),
  revoked_at, case when revoked_at is not null then 'removed' end
from public.todo_shares
where recipient_id is not null
order by todo_id, recipient_id, (revoked_at is null) desc, created_at desc;

insert into public.todo_invites (id, todo_id, invited_email, token_hash, accepted_by, accepted_at, declined_at, revoked_at, created_at)
select id, todo_id, invited_email, token_hash, recipient_id,
  case when recipient_id is not null then coalesce(accepted_at, created_at) end,
  declined_at, revoked_at, created_at
from public.todo_shares
where mode = 'invite';

-- Only links nobody has used yet. A link that died on acceptance must stay dead.
insert into public.todo_links (id, todo_id, token_hash, created_at)
select id, todo_id, token_hash, created_at
from public.todo_shares
where mode = 'link' and recipient_id is null and revoked_at is null;

insert into private.link_declines (link_id, user_id, created_at)
select d.share_id, d.user_id, d.created_at
from private.share_declines d
where exists (select 1 from public.todo_links l where l.id = d.share_id);

do $$
begin
  if (select count(distinct (todo_id, recipient_id)) from public.todo_shares where recipient_id is not null)
     <> (select count(*) from public.todo_members)
  or (select count(distinct (todo_id, recipient_id)) from public.todo_shares where recipient_id is not null and revoked_at is null)
     <> (select count(*) from public.todo_members where ended_at is null)
  or (select count(*) from public.todo_shares where mode = 'invite') <> (select count(*) from public.todo_invites)
  or (select count(*) from public.todo_shares where mode = 'link' and recipient_id is null and revoked_at is null)
     <> (select count(*) from public.todo_links)
  then raise exception 'share migration counts do not match';
  end if;
end;
$$;

alter table public.invite_email_attempts
  add column invite_id uuid unique references public.todo_invites (id) on delete set null;
update public.invite_email_attempts a set invite_id = a.share_id
where exists (select 1 from public.todo_invites i where i.id = a.share_id);

-- Retire the old table and what only it needed.
drop function public.revoke_share(uuid);
drop function public.claim_invite_email(uuid);
drop trigger todos_notify_delete on public.todos;
drop trigger todos_notify_status on public.todos;
alter table public.invite_email_attempts drop column share_id;
alter table public.notifications drop column share_id;
drop function private.notify(uuid, text, uuid, uuid, text, boolean);
drop table private.share_declines;

-- Access helpers. Existing policies on todos and history call these by name.
create or replace function private.is_recipient(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.todo_members
    where todo_id = p_todo_id and user_id = auth.uid() and ended_at is null
  );
$$;

create or replace function private.is_connected(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  with involved as (
    select id as todo_id, owner_id as user_id from public.todos
    union all
    select todo_id, user_id from public.todo_members where ended_at is null
  )
  select exists (
    select 1 from involved me join involved them using (todo_id)
    where me.user_id = auth.uid() and them.user_id = p_user_id
  );
$$;

drop table public.todo_shares;

revoke all on public.todo_members, public.todo_invites, public.todo_links from anon, authenticated;
grant select on public.todo_members to authenticated;
-- Never the token hashes. All writes go through the functions below.
grant select (id, todo_id, invited_email, accepted_at, declined_at, revoked_at, created_at) on public.todo_invites to authenticated;
grant select (id, todo_id, revoked_at, created_at) on public.todo_links to authenticated;

alter table public.todo_members enable row level security;
alter table public.todo_invites enable row level security;
alter table public.todo_links enable row level security;

create policy "involved people read members" on public.todo_members
  for select to authenticated
  using (user_id = (select auth.uid()) or private.owns_todo(todo_id) or private.is_recipient(todo_id));
create policy "owners read invites" on public.todo_invites
  for select to authenticated using (private.owns_todo(todo_id));
create policy "owners read links" on public.todo_links
  for select to authenticated using (private.owns_todo(todo_id));

alter publication supabase_realtime add table public.todo_members, public.todo_invites;

-- Status rules
create or replace function private.guard_todo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  allowed boolean;
begin
  if tg_op = 'INSERT' then
    if new.status not in ('open', 'done') then
      raise exception 'invalid initial status %', new.status using errcode = '23514';
    end if;
    new.description_version := 0;
    return new;
  end if;

  new.description_version := old.description_version
    + case when new.description is distinct from old.description then 1 else 0 end;

  if new.status is distinct from old.status then
    if not exists (select 1 from public.todo_members where todo_id = new.id and ended_at is null) then
      allowed := new.status = 'done' or (new.status = 'open' and old.status <> 'open');
    else
      allowed := case
        when old.status = 'open' and new.status = 'accepted' then true
        when old.status = 'accepted' and new.status = 'in_progress' then
          exists (select 1 from public.todo_members where todo_id = new.id and user_id = auth.uid() and ended_at is null)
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

-- Everything that changes a todo's status or membership takes the same row lock first,
-- so e.g. "last member leaves" and "someone joins" cannot interleave. It is the lock an
-- UPDATE takes anyway: a weaker one would deadlock when upgraded.
create or replace function public.set_todo_status(p_todo_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.todos set status = p_status where id = p_todo_id;
end;
$$;

create or replace function public.set_todo_description(p_todo_id uuid, p_description text, p_version integer) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.todos
    set description = case when btrim(p_description, E' \t\n\r') = '' then null else p_description end
    where id = p_todo_id and description_version = p_version;
  return found;
end;
$$;

-- Token functions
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

  if t.owner_id = auth.uid() then
    return jsonb_build_object('state', 'owner', 'title', t.title);
  end if;

  if i.id is not null then
    if i.accepted_at is not null then
      if i.accepted_by = auth.uid() and private.is_recipient(t.id) then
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

  if private.is_recipient(t.id) then
    return jsonb_build_object('state', 'accepted_by_you', 'title', t.title);
  end if;

  if l.id is not null then
    if exists (select 1 from public.todo_members where todo_id = t.id and user_id = auth.uid() and end_reason = 'removed') then
      return jsonb_build_object('state', 'unavailable');
    end if;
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

  -- Read the credential only now that we hold the lock: it may have just been withdrawn.
  select * into i from public.todo_invites where token_hash = hash and revoked_at is null;
  if found then
    if i.accepted_at is not null then return i.accepted_by = auth.uid() and private.is_recipient(tid); end if;
    if i.declined_at is not null or not exists (
      select 1 from auth.users
      where id = auth.uid() and email_confirmed_at is not null
        and private.canonical_email(email) = private.canonical_email(i.invited_email)
    ) then return false; end if;
    if private.is_recipient(tid) then return true; end if;
    update public.todo_invites set accepted_by = auth.uid(), accepted_at = now() where id = i.id;
  else
    select * into l from public.todo_links where token_hash = hash and revoked_at is null;
    if not found then return false; end if;
    if private.is_recipient(tid) then return true; end if;
    if exists (select 1 from private.link_declines where link_id = l.id and user_id = auth.uid())
      or exists (select 1 from public.todo_members where todo_id = tid and user_id = auth.uid() and end_reason = 'removed')
    then return false; end if;
  end if;

  insert into public.todo_members (todo_id, user_id) values (tid, auth.uid())
  on conflict (todo_id, user_id) do update set joined_at = now(), ended_at = null, end_reason = null;
  update public.todos set status = 'accepted' where id = tid and status = 'open';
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
      select 1 from auth.users
      where id = auth.uid() and email_confirmed_at is not null
        and private.canonical_email(email) = private.canonical_email(i.invited_email)
    ) then return false; end if;
    update public.todo_invites set declined_at = coalesce(declined_at, now()) where id = i.id;
    return true;
  end if;

  select * into l from public.todo_links where token_hash = hash and revoked_at is null;
  if not found or private.owns_todo(l.todo_id) or private.is_recipient(l.todo_id) then return false; end if;
  insert into private.link_declines (link_id, user_id) values (l.id, auth.uid()) on conflict do nothing;
  return true;
end;
$$;

-- Owner and member functions
create function public.invite_to_todo(p_todo_id uuid, p_email text, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not private.owns_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;

  if exists (
    select 1 from auth.users u
    where u.email_confirmed_at is not null
      and private.canonical_email(u.email) = private.canonical_email(p_email)
      and (u.id = auth.uid() or exists (
        select 1 from public.todo_members m where m.todo_id = p_todo_id and m.user_id = u.id and m.ended_at is null))
  ) then return jsonb_build_object('status', 'member'); end if;

  if exists (
    select 1 from public.todo_invites
    where todo_id = p_todo_id and accepted_at is null and declined_at is null and revoked_at is null
      and private.canonical_email(invited_email) = private.canonical_email(p_email)
  ) then return jsonb_build_object('status', 'exists'); end if;

  insert into public.todo_invites (todo_id, invited_email, token_hash)
  values (p_todo_id, p_email, p_token_hash) returning id into new_id;
  return jsonb_build_object('status', 'created', 'id', new_id);
end;
$$;

create function public.withdraw_invite(p_invite_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  tid uuid;
begin
  select todo_id into tid from public.todo_invites where id = p_invite_id;
  if tid is null or not private.owns_todo(tid) then raise exception 'not allowed' using errcode = '42501'; end if;
  perform 1 from public.todos where id = tid for no key update;
  update public.todo_invites set revoked_at = now()
  where id = p_invite_id and accepted_at is null and revoked_at is null;
end;
$$;

create function public.replace_todo_link(p_todo_id uuid, p_token_hash text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not private.owns_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.todo_links set revoked_at = now() where todo_id = p_todo_id and revoked_at is null;
  insert into public.todo_links (todo_id, token_hash) values (p_todo_id, p_token_hash);
end;
$$;

create function public.turn_off_todo_link(p_todo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not private.owns_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.todo_links set revoked_at = now() where todo_id = p_todo_id and revoked_at is null;
end;
$$;

create function public.remove_member(p_todo_id uuid, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not private.owns_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;

  update public.todo_members set ended_at = now(), end_reason = 'removed'
  where todo_id = p_todo_id and user_id = p_user_id and (ended_at is null or end_reason = 'left');
  -- An invite sent before the removal must not be a way back in. A new one is.
  update public.todo_invites i set revoked_at = now()
  from auth.users u
  where u.id = p_user_id and i.todo_id = p_todo_id and i.accepted_at is null and i.revoked_at is null
    and private.canonical_email(i.invited_email) = private.canonical_email(u.email);
  update public.todos set status = 'open'
  where id = p_todo_id and status in ('accepted', 'in_progress')
    and not exists (select 1 from public.todo_members where todo_id = p_todo_id and ended_at is null);
end;
$$;

create function public.leave_todo(p_todo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not private.is_recipient(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;

  update public.todo_members set ended_at = now(), end_reason = 'left'
  where todo_id = p_todo_id and user_id = auth.uid() and ended_at is null;
  update public.todos set status = 'open'
  where id = p_todo_id and status in ('accepted', 'in_progress')
    and not exists (select 1 from public.todo_members where todo_id = p_todo_id and ended_at is null);
end;
$$;

revoke all on function public.invite_to_todo(uuid, text, text), public.withdraw_invite(uuid),
  public.replace_todo_link(uuid, text), public.turn_off_todo_link(uuid),
  public.remove_member(uuid, uuid), public.leave_todo(uuid) from public, anon, authenticated;
grant execute on function public.invite_to_todo(uuid, text, text), public.withdraw_invite(uuid),
  public.replace_todo_link(uuid, text), public.turn_off_todo_link(uuid),
  public.remove_member(uuid, uuid), public.leave_todo(uuid) to authenticated;

-- Invitation emails and remembered addresses now hang off invites.
create function public.claim_invite_email(p_invite_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  address text;
begin
  if auth.uid() is null then return jsonb_build_object('status', 'refused'); end if;
  perform pg_advisory_xact_lock(hashtextextended('invite-email:' || auth.uid()::text, 0));

  select i.invited_email into address
  from public.todo_invites i join public.todos t on t.id = i.todo_id
  where i.id = p_invite_id and t.owner_id = auth.uid()
    and i.revoked_at is null and i.accepted_at is null and i.declined_at is null;
  if address is null
    or exists (select 1 from public.invite_email_attempts where invite_id = p_invite_id)
  then return jsonb_build_object('status', 'refused'); end if;

  if (select count(*) from public.invite_email_attempts
      where user_id = auth.uid() and created_at > now() - interval '24 hours') >= 20
  then return jsonb_build_object('status', 'limited'); end if;

  insert into public.invite_email_attempts (user_id, invite_id) values (auth.uid(), p_invite_id);
  return jsonb_build_object('status', 'send', 'email', address, 'sender',
    coalesce((select display_name from public.profiles where id = auth.uid()), 'Someone'));
end;
$$;

revoke all on function public.claim_invite_email(uuid) from public, anon;
grant execute on function public.claim_invite_email(uuid) to authenticated;

create trigger todo_invites_remember
  after insert on public.todo_invites
  for each row execute function private.remember_invite();

create or replace function private.backfill_invite_contacts() returns void
language sql set search_path = '' as $$
  insert into public.invite_contacts (owner_id, canonical, email, last_invited_at)
  select distinct on (t.owner_id, private.canonical_email(i.invited_email))
    t.owner_id, private.canonical_email(i.invited_email), i.invited_email, i.created_at
  from public.todo_invites i join public.todos t on t.id = i.todo_id
  order by t.owner_id, private.canonical_email(i.invited_email), i.created_at desc
  on conflict do nothing;
$$;

-- Notifications
alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'accepted', 'left', 'invite_declined', 'started', 'done_by_recipient', 'reopened_by_recipient',
  'done_by_owner', 'reopened_by_owner', 'revoked', 'deleted'
));

create function private.notify(p_user uuid, p_kind text, p_todo_id uuid, p_title text, p_email boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- No actor means a system operation (such as an account deletion cascade).
  if auth.uid() is null or p_user is null or p_user = auth.uid() then return; end if;
  insert into public.notifications (user_id, kind, todo_id, actor_name, todo_title, email_due_at)
  values (
    p_user, p_kind, p_todo_id,
    coalesce((select display_name from public.profiles where id = auth.uid()), 'Someone'),
    p_title,
    case when p_email then now() + interval '30 seconds' end
  );
end;
$$;

create function private.notify_member_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t public.todos;
begin
  select * into t from public.todos where id = new.todo_id;
  if not found then return null; end if;

  if new.ended_at is null and (tg_op = 'INSERT' or old.ended_at is not null) then
    perform private.notify(t.owner_id, 'accepted', t.id, t.title, false);
    perform private.notify(m.user_id, 'accepted', t.id, t.title, false)
      from public.todo_members m where m.todo_id = t.id and m.ended_at is null;
  elsif tg_op = 'UPDATE' and old.ended_at is null and new.end_reason = 'left' then
    perform private.notify(t.owner_id, 'left', t.id, t.title, false);
  elsif tg_op = 'UPDATE' and old.ended_at is null and new.end_reason = 'removed' then
    perform private.notify(new.user_id, 'revoked', t.id, t.title, false);
  end if;
  return null;
end;
$$;

create trigger todo_members_notify
  after insert or update on public.todo_members
  for each row execute function private.notify_member_change();

create function private.notify_invite_declined() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify(t.owner_id, 'invite_declined', t.id, t.title, true)
    from public.todos t where t.id = new.todo_id;
  return null;
end;
$$;

create trigger todo_invites_notify
  after update of declined_at on public.todo_invites
  for each row when (old.declined_at is null and new.declined_at is not null)
  execute function private.notify_invite_declined();

create or replace function private.notify_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  by_owner boolean := auth.uid() is not distinct from new.owner_id;
  kind text;
  person record;
begin
  -- open -> accepted is reported by the membership trigger.
  kind := case
    when old.status = 'accepted' and new.status = 'in_progress' then 'started'
    when new.status = 'done' then case when by_owner then 'done_by_owner' else 'done_by_recipient' end
    when old.status = 'done' and new.status = 'accepted' then case when by_owner then 'reopened_by_owner' else 'reopened_by_recipient' end
  end;
  if kind is null then return null; end if;
  if not exists (select 1 from public.todo_members where todo_id = new.id and ended_at is null) then return null; end if;

  for person in
    select new.owner_id as id, true as is_owner
    union all
    select user_id, false from public.todo_members where todo_id = new.id and ended_at is null
  loop
    perform private.notify(person.id, kind, new.id, new.title,
      (kind = 'done_by_recipient' and person.is_owner) or (kind = 'reopened_by_owner' and not person.is_owner));
  end loop;
  return null;
end;
$$;

create trigger todos_notify_status
  after update of status on public.todos
  for each row when (old.status is distinct from new.status)
  execute function private.notify_status_change();

create or replace function private.notify_todo_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify(user_id, 'deleted', null, old.title, false)
    from public.todo_members where todo_id = old.id and ended_at is null;
  return old;
end;
$$;

create trigger todos_notify_delete
  before delete on public.todos
  for each row execute function private.notify_todo_delete();

revoke all on function private.notify(uuid, text, uuid, text, boolean),
  private.notify_member_change(), private.notify_invite_declined() from public;

create or replace function public.claim_due_emails(p_limit integer default 20)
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
    -- Only a later status event replaces a status email. Joins, leaves and starts don't.
    or (n.kind in ('done_by_recipient', 'reopened_by_owner') and exists (
      select 1 from public.notifications newer
      where newer.todo_id = n.todo_id and newer.user_id = n.user_id and newer.id > n.id
        and newer.kind in ('done_by_recipient', 'done_by_owner', 'reopened_by_recipient', 'reopened_by_owner')
    ))
    or not exists (
      select 1 from public.todos t
      where t.id = n.todo_id
        and (t.owner_id = n.user_id or exists (
          select 1 from public.todo_members m where m.todo_id = t.id and m.user_id = n.user_id and m.ended_at is null))
        and not (n.kind = 'done_by_recipient' and t.status <> 'done')
        and not (n.kind = 'reopened_by_owner' and t.status = 'done')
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
