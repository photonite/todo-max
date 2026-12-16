-- Helpers used by policies live outside the exposed schema. They are security
-- definer so that policies on todos and todo_shares do not recurse into each other.
create schema private;
grant usage on schema private to authenticated;

-- Profiles: display names only, never emails.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null
);

create function private.display_name_from(meta jsonb) returns text
language sql immutable set search_path = '' as $$
  select coalesce(nullif(btrim(meta ->> 'full_name'), ''), nullif(btrim(meta ->> 'name'), ''), 'Someone');
$$;

create function private.sync_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, private.display_name_from(new.raw_user_meta_data))
  on conflict (id) do update set display_name = excluded.display_name;
  return new;
end;
$$;

create trigger on_auth_user_profile
  after insert or update of raw_user_meta_data on auth.users
  for each row execute function private.sync_profile();

insert into public.profiles (id, display_name)
select id, private.display_name_from(raw_user_meta_data) from auth.users
on conflict (id) do nothing;

-- Shares
create table public.todo_shares (
  id uuid primary key default gen_random_uuid(),
  todo_id uuid not null references public.todos (id) on delete cascade,
  mode text not null check (mode in ('link', 'invite')),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  invited_email text,
  recipient_id uuid references auth.users (id) on delete cascade,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check ((mode = 'invite') = (invited_email is not null))
);

create unique index todo_shares_one_active on public.todo_shares (todo_id) where revoked_at is null;
create index todo_shares_recipient_idx on public.todo_shares (recipient_id);

create function private.owns_todo(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.todos where id = p_todo_id and owner_id = auth.uid());
$$;

create function private.is_recipient(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.todo_shares
    where todo_id = p_todo_id and recipient_id = auth.uid() and revoked_at is null
  );
$$;

create function private.is_connected(p_user_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.todo_shares s join public.todos t on t.id = s.todo_id
    where s.revoked_at is null and s.recipient_id is not null
      and ((t.owner_id = auth.uid() and s.recipient_id = p_user_id)
        or (s.recipient_id = auth.uid() and t.owner_id = p_user_id))
  );
$$;

revoke all on all functions in schema private from public;
grant execute on function private.owns_todo(uuid), private.is_recipient(uuid), private.is_connected(uuid) to authenticated;

revoke all on public.profiles, public.todo_shares from anon, authenticated;
grant select on public.profiles to authenticated;
grant select on public.todo_shares to authenticated;
grant insert (todo_id, mode, token_hash, invited_email) on public.todo_shares to authenticated;

alter table public.profiles enable row level security;
create policy "read own and connected profiles" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or private.is_connected(id));

alter table public.todo_shares enable row level security;
-- A former recipient keeps sight of their revoked share row (not the todo), which is
-- also how their open list learns about the revocation over Realtime.
create policy "owners and recipients read shares" on public.todo_shares
  for select to authenticated
  using (private.owns_todo(todo_id) or recipient_id = (select auth.uid()));
create policy "owners create shares" on public.todo_shares
  for insert to authenticated
  with check (private.owns_todo(todo_id) and recipient_id is null and revoked_at is null);

create policy "recipients read shared todos" on public.todos
  for select to authenticated using (private.is_recipient(id));

-- Statuses, transitions and description versions
alter table public.todos drop constraint todos_status_check;
alter table public.todos add constraint todos_status_check
  check (status in ('open', 'accepted', 'in_progress', 'done'));
alter table public.todos add column description_version integer not null default 0;

create function private.guard_todo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  recipient uuid;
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
    select recipient_id into recipient from public.todo_shares
      where todo_id = new.id and revoked_at is null and recipient_id is not null;
    if recipient is null then
      allowed := new.status = 'done' or (new.status = 'open' and old.status <> 'open');
    else
      allowed := case
        when old.status = 'open' and new.status = 'accepted' then true
        when old.status = 'accepted' and new.status = 'in_progress' then auth.uid() is not distinct from recipient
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

create trigger todos_guard
  before insert or update on public.todos
  for each row execute function private.guard_todo();

-- Description history, written only by trigger. The author's name is stored with
-- the entry so it stays readable after a share is revoked.
create table public.todo_description_history (
  id bigint generated always as identity primary key,
  todo_id uuid not null references public.todos (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  author_name text not null,
  previous text,
  next text,
  created_at timestamptz not null default now()
);

create index todo_description_history_todo_idx on public.todo_description_history (todo_id, id desc);

revoke all on public.todo_description_history from anon, authenticated;
grant select on public.todo_description_history to authenticated;
alter table public.todo_description_history enable row level security;
create policy "owners and recipients read history" on public.todo_description_history
  for select to authenticated
  using (private.owns_todo(todo_id) or private.is_recipient(todo_id));

create function private.record_description_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.todo_description_history (todo_id, author_id, author_name, previous, next)
  values (
    new.id, auth.uid(),
    coalesce((select display_name from public.profiles where id = auth.uid()), 'Someone'),
    old.description, new.description
  );
  return null;
end;
$$;

create trigger todos_description_history
  after update on public.todos
  for each row when (new.description is distinct from old.description)
  execute function private.record_description_change();

revoke all on function private.sync_profile(), private.guard_todo(), private.record_description_change() from public;

-- API functions
create function public.get_share_preview(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s public.todo_shares;
  t public.todos;
  sender text;
  email text;
begin
  select * into s from public.todo_shares
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') and revoked_at is null;
  if not found then return jsonb_build_object('state', 'unavailable'); end if;

  select * into t from public.todos where id = s.todo_id;
  if t.owner_id = auth.uid() then
    return jsonb_build_object('state', 'owner', 'title', t.title);
  end if;
  if s.recipient_id is not null then
    if s.recipient_id = auth.uid() then
      return jsonb_build_object('state', 'accepted_by_you', 'title', t.title);
    end if;
    return jsonb_build_object('state', 'unavailable');
  end if;

  if s.mode = 'invite' then
    if auth.uid() is null then return jsonb_build_object('state', 'invite_signed_out'); end if;
    select u.email into email from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
    if email is null or lower(email) <> lower(s.invited_email) then
      return jsonb_build_object('state', 'invite_wrong_account', 'masked_email',
        left(s.invited_email, 1) || '***@' || split_part(s.invited_email, '@', 2));
    end if;
  end if;

  select display_name into sender from public.profiles where id = t.owner_id;
  return jsonb_build_object('state', 'available', 'title', t.title, 'sender', coalesce(sender, 'Someone'));
end;
$$;

create function public.accept_share(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  s public.todo_shares;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;

  select * into s from public.todo_shares
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') and revoked_at is null
    for update;
  if not found or s.recipient_id is not null then return false; end if;
  if exists (select 1 from public.todos where id = s.todo_id and owner_id = auth.uid()) then return false; end if;
  if s.mode = 'invite' and not exists (
    select 1 from auth.users
    where id = auth.uid() and email_confirmed_at is not null and lower(email) = lower(s.invited_email)
  ) then return false; end if;

  update public.todo_shares set recipient_id = auth.uid(), accepted_at = now() where id = s.id;
  update public.todos set status = 'accepted' where id = s.todo_id and status = 'open';
  return true;
end;
$$;

create function public.revoke_share(p_todo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.owns_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.todo_shares set revoked_at = now() where todo_id = p_todo_id and revoked_at is null;
  update public.todos set status = 'open' where id = p_todo_id and status in ('accepted', 'in_progress');
end;
$$;

create function public.set_todo_status(p_todo_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Hold the active share, so a concurrent revoke waits for this change.
  perform 1 from public.todo_shares where todo_id = p_todo_id and revoked_at is null for share;
  if not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.todos set status = p_status where id = p_todo_id;
end;
$$;

-- Returns false when the description changed since p_version was loaded.
create function public.set_todo_description(p_todo_id uuid, p_description text, p_version integer) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todo_shares where todo_id = p_todo_id and revoked_at is null for share;
  if not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.todos
    set description = case when btrim(p_description, E' \t\n\r') = '' then null else p_description end
    where id = p_todo_id and description_version = p_version;
  return found;
end;
$$;

revoke all on function public.get_share_preview(text), public.accept_share(text), public.revoke_share(uuid),
  public.set_todo_status(uuid, text), public.set_todo_description(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.get_share_preview(text) to anon, authenticated;
grant execute on function public.accept_share(text), public.revoke_share(uuid),
  public.set_todo_status(uuid, text), public.set_todo_description(uuid, text, integer) to authenticated;

alter publication supabase_realtime add table public.todos, public.todo_shares;
