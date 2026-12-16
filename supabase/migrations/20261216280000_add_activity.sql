-- What happened on a todo and who did it. Replaces todo_description_history, which
-- was this for one kind of event.

create table public.todo_activity (
  id bigint generated always as identity primary key,
  todo_id uuid not null references public.todos (id) on delete cascade,
  kind text not null check (kind in (
    'created', 'renamed', 'due_date', 'description',
    'started', 'done', 'reopened', 'undone',
    'accepted', 'joined', 'left', 'removed',
    'invited', 'withdrew', 'declined',
    'link_on', 'link_replaced', 'link_off'
  )),
  -- Names are stored with the entry, so it stays readable after the person is gone.
  actor_id uuid references auth.users (id) on delete set null,
  actor_name text,
  subject_id uuid references auth.users (id) on delete set null,
  subject_name text,
  -- The invited address is never copied here. Members can read this table, and only
  -- the owner can read todo_invites, so joining through this is what keeps it private.
  invite_id uuid references public.todo_invites (id) on delete set null,
  previous text,
  next text,
  created_at timestamptz not null default now()
);

create index todo_activity_todo_idx on public.todo_activity (todo_id, id desc);

revoke all on public.todo_activity from anon, authenticated;
grant select on public.todo_activity to authenticated;
alter table public.todo_activity enable row level security;
create policy "owners and members read activity" on public.todo_activity
  for select to authenticated
  using (private.owns_todo(todo_id) or private.is_recipient(todo_id));

alter publication supabase_realtime add table public.todo_activity;

-- Carry the description history over, oldest first so ids keep the original order.
insert into public.todo_activity (todo_id, kind, actor_id, actor_name, previous, next, created_at)
select todo_id, 'description', author_id, author_name, previous, next, created_at
from public.todo_description_history
order by id;

do $$
begin
  if (select count(*) from public.todo_description_history) <> (select count(*) from public.todo_activity) then
    raise exception 'history migration counts do not match';
  end if;
end;
$$;

drop trigger todos_description_history on public.todos;
drop function private.record_description_change();
drop table public.todo_description_history;

-- p_anonymous: leave the current user off the entry. Someone declining an invite is
-- the person who was invited, so naming them would reveal who that was.
create function private.log_activity(
  p_todo_id uuid,
  p_kind text,
  p_previous text default null,
  p_next text default null,
  p_invite_id uuid default null,
  p_subject_id uuid default null,
  p_anonymous boolean default false
) returns void
language sql security definer set search_path = '' as $$
  insert into public.todo_activity (todo_id, kind, actor_id, actor_name, subject_id, subject_name, invite_id, previous, next)
  values (
    p_todo_id, p_kind,
    case when p_anonymous then null else auth.uid() end,
    case when p_anonymous then null else (select display_name from public.profiles where id = auth.uid()) end,
    p_subject_id,
    (select display_name from public.profiles where id = p_subject_id),
    p_invite_id, p_previous, p_next
  );
$$;

revoke all on function private.log_activity(uuid, text, text, text, uuid, uuid, boolean) from public, anon, authenticated;

create function private.log_todo_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform private.log_activity(new.id, 'created');
    return null;
  end if;

  if new.title is distinct from old.title then
    perform private.log_activity(new.id, 'renamed', old.title, new.title);
  end if;
  if new.due_date is distinct from old.due_date then
    perform private.log_activity(new.id, 'due_date', old.due_date::text, new.due_date::text);
  end if;
  if new.description is distinct from old.description then
    perform private.log_activity(new.id, 'description', old.description, new.description);
  end if;

  if new.status is distinct from old.status then
    -- Other transitions follow from someone joining or going, which is logged as that.
    if private.is_undo(new.id) then
      perform private.log_activity(new.id, 'undone');
    elsif new.status = 'done' then
      perform private.log_activity(new.id, 'done');
    elsif old.status = 'done' then
      perform private.log_activity(new.id, 'reopened');
    elsif old.status = 'accepted' and new.status = 'in_progress' then
      perform private.log_activity(new.id, 'started');
    end if;
  end if;
  return null;
end;
$$;

revoke all on function private.log_todo_change() from public, anon, authenticated;

create trigger todos_activity
  after insert or update on public.todos
  for each row execute function private.log_todo_change();

-- The sharing functions, as before plus logging. They log here rather than from
-- triggers because only they know the intent: replacing a link is a revoke and an
-- insert, and leaving and being removed are the same update.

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
      select 1 from auth.users
      where id = auth.uid() and email_confirmed_at is not null
        and private.canonical_email(email) = private.canonical_email(i.invited_email)
    ) then return false; end if;
    if i.declined_at is null then
      update public.todo_invites set declined_at = now() where id = i.id;
      perform private.log_activity(i.todo_id, 'declined', p_invite_id => i.id, p_anonymous => true);
    end if;
    return true;
  end if;

  select * into l from public.todo_links where token_hash = hash and revoked_at is null;
  if not found or private.owns_todo(l.todo_id) or private.is_recipient(l.todo_id) then return false; end if;
  insert into private.link_declines (link_id, user_id) values (l.id, auth.uid()) on conflict do nothing;
  return true;
end;
$$;

create or replace function public.invite_to_todo(p_todo_id uuid, p_email text, p_token_hash text) returns jsonb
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
  perform private.log_activity(p_todo_id, 'invited', p_invite_id => new_id);
  return jsonb_build_object('status', 'created', 'id', new_id);
end;
$$;

create or replace function public.withdraw_invite(p_invite_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  tid uuid;
  was_declined boolean;
begin
  select todo_id into tid from public.todo_invites where id = p_invite_id;
  if tid is null or not private.owns_todo(tid) then raise exception 'not allowed' using errcode = '42501'; end if;
  perform 1 from public.todos where id = tid for no key update;
  update public.todo_invites set revoked_at = now()
  where id = p_invite_id and accepted_at is null and revoked_at is null
  returning declined_at is not null into was_declined;
  -- Clearing a declined invite off the list is not withdrawing it.
  if found and not was_declined then
    perform private.log_activity(tid, 'withdrew', p_invite_id => p_invite_id);
  end if;
end;
$$;

create or replace function public.replace_todo_link(p_todo_id uuid, p_token_hash text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  was_on boolean;
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not private.owns_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.todo_links set revoked_at = now() where todo_id = p_todo_id and revoked_at is null;
  was_on := found;
  insert into public.todo_links (todo_id, token_hash) values (p_todo_id, p_token_hash);
  perform private.log_activity(p_todo_id, case when was_on then 'link_replaced' else 'link_on' end);
end;
$$;

create or replace function public.turn_off_todo_link(p_todo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not private.owns_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.todo_links set revoked_at = now() where todo_id = p_todo_id and revoked_at is null;
  if found then
    perform private.log_activity(p_todo_id, 'link_off');
  end if;
end;
$$;

create or replace function public.remove_member(p_todo_id uuid, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not private.owns_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;

  update public.todo_members set ended_at = now(), end_reason = 'removed'
  where todo_id = p_todo_id and user_id = p_user_id and (ended_at is null or end_reason = 'left');
  if found then
    perform private.log_activity(p_todo_id, 'removed', p_subject_id => p_user_id);
  end if;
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

create or replace function public.leave_todo(p_todo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not private.is_recipient(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;

  update public.todo_members set ended_at = now(), end_reason = 'left'
  where todo_id = p_todo_id and user_id = auth.uid() and ended_at is null;
  if found then
    perform private.log_activity(p_todo_id, 'left');
  end if;
  update public.todos set status = 'open'
  where id = p_todo_id and status in ('accepted', 'in_progress')
    and not exists (select 1 from public.todo_members where todo_id = p_todo_id and ended_at is null);
end;
$$;
