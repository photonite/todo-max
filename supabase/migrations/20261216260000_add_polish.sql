-- How a note looks. Only owners can update a todo row, so no new policy is needed.
-- The random default also gives every existing todo a color.
alter table public.todos
  add column color text not null
    default (array['yellow', 'pink', 'blue', 'green', 'orange', 'lilac'])[1 + floor(random() * 6)::int]
    check (color in ('yellow', 'pink', 'blue', 'green', 'orange', 'lilac')),
  add column paper text not null default 'plain'
    check (paper in ('plain', 'lined', 'grid', 'dotted'));

-- Profile photos. User metadata is writable by the user, and this address is loaded by the
-- browsers of everyone they share with, so only Google's image host is accepted.
alter table public.profiles
  add column avatar_url text check (avatar_url ~ '^https://lh3\.googleusercontent\.com/');

create function private.avatar_from(meta jsonb) returns text
language sql immutable set search_path = '' as $$
  select url from coalesce(meta ->> 'avatar_url', meta ->> 'picture') as url
  where url ~ '^https://lh3\.googleusercontent\.com/';
$$;

create or replace function private.sync_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, private.display_name_from(new.raw_user_meta_data), private.avatar_from(new.raw_user_meta_data))
  on conflict (id) do update set display_name = excluded.display_name, avatar_url = excluded.avatar_url;
  return new;
end;
$$;

update public.profiles p set avatar_url = private.avatar_from(u.raw_user_meta_data)
from auth.users u where u.id = p.id;

revoke all on function private.avatar_from(jsonb) from public;

-- Undoing a completion. Who finished a todo, from which status, and when.
-- Only the functions below write here, which is what lets the guard trust it.
create table private.completions (
  todo_id uuid primary key references public.todos (id) on delete cascade,
  actor uuid not null references auth.users (id) on delete cascade,
  previous text not null check (previous in ('open', 'accepted', 'in_progress')),
  completed_at timestamptz not null default now(),
  -- Set by undo_complete for the duration of its own status update.
  undoing boolean not null default false
);
revoke all on private.completions from public, anon, authenticated;

create function private.track_completion() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'done' and auth.uid() is not null then
    insert into private.completions (todo_id, actor, previous) values (new.id, auth.uid(), old.status)
    on conflict (todo_id) do update
      set actor = excluded.actor, previous = excluded.previous, completed_at = now(), undoing = false;
  else
    delete from private.completions where todo_id = new.id and not undoing;
  end if;
  return null;
end;
$$;

create trigger todos_track_completion
  after update of status on public.todos
  for each row when (old.status is distinct from new.status)
  execute function private.track_completion();

create function private.is_undo(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.completions where todo_id = p_todo_id and undoing);
$$;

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

  if new.status is distinct from old.status and not private.is_undo(new.id) then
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

create or replace function private.notify_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  by_owner boolean := auth.uid() is not distinct from new.owner_id;
  kind text;
  person record;
begin
  -- Taking back a mis-tap is not news.
  if private.is_undo(new.id) then return null; end if;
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

create function public.undo_complete(p_todo_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  c private.completions;
  has_members boolean;
begin
  if auth.uid() is null then return false; end if;
  perform 1 from public.todos where id = p_todo_id and status = 'done' for no key update;
  if not found then return false; end if;
  if not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id)) then return false; end if;

  update private.completions set undoing = true
  where todo_id = p_todo_id and actor = auth.uid() and completed_at > now() - interval '30 seconds'
  returning * into c;
  if not found then return false; end if;

  -- People may have joined or left since: keep the status consistent with who is on it now.
  select exists (select 1 from public.todo_members where todo_id = p_todo_id and ended_at is null) into has_members;
  update public.todos set status = case
    when not has_members then 'open'
    when c.previous = 'open' then 'accepted'
    else c.previous
  end where id = p_todo_id;

  -- Deleting the notifications also cancels any email they had scheduled.
  delete from public.notifications
  where todo_id = p_todo_id and kind in ('done_by_owner', 'done_by_recipient') and created_at >= c.completed_at;
  delete from private.completions where todo_id = p_todo_id;
  return true;
end;
$$;

revoke all on function private.track_completion(), private.is_undo(uuid) from public;
revoke all on function public.undo_complete(uuid) from public, anon;
grant execute on function public.undo_complete(uuid) to authenticated;
