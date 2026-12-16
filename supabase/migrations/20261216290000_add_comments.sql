-- Comments on a todo. They share a timeline with todo_activity on screen, but live in
-- their own table: activity stays append-only, comments can be edited and deleted.

create table public.todo_entries (
  id bigint generated always as identity primary key,
  todo_id uuid not null references public.todos (id) on delete cascade,
  kind text not null default 'text' check (kind in ('text')),
  author_id uuid references auth.users (id) on delete set null,
  -- Stored with the comment, so it stays readable after the author is gone.
  author_name text not null,
  body text,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  -- Deleting is an update, so Realtime can tell the right people. The text goes.
  check (case when deleted_at is null then coalesce(char_length(body) between 1 and 2000, false) else body is null end)
);

create index todo_entries_todo_idx on public.todo_entries (todo_id, id);

revoke all on public.todo_entries from anon, authenticated;
grant select on public.todo_entries to authenticated;
alter table public.todo_entries enable row level security;
create policy "owners and members read comments" on public.todo_entries
  for select to authenticated
  using (private.owns_todo(todo_id) or private.is_recipient(todo_id));

alter publication supabase_realtime add table public.todo_entries;

-- One unread comment notification per person and todo, counting what it covers.
alter table public.notifications
  add column comment_count integer not null default 0,
  add column actor_names text[] not null default '{}',
  add column first_entry_id bigint,
  add column updated_at timestamptz not null default now();
update public.notifications set updated_at = created_at;

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'accepted', 'left', 'invite_declined', 'started', 'done_by_recipient', 'reopened_by_recipient',
  'done_by_owner', 'reopened_by_owner', 'revoked', 'deleted', 'commented'
));

create unique index notifications_unread_comments_idx on public.notifications (user_id, todo_id)
  where kind = 'commented' and read_at is null;

create function private.clean_comment(p_body text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  body text := regexp_replace(replace(coalesce(p_body, ''), E'\r\n', E'\n'), '^\s+|\s+$', '', 'g');
begin
  if char_length(body) not between 1 and 2000 then
    raise exception 'a comment is 1 to 2000 characters' using errcode = 'check_violation';
  end if;
  return body;
end;
$$;

create function public.add_comment(p_todo_id uuid, p_body text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  t public.todos;
  who text;
  new_id bigint;
begin
  if auth.uid() is null or not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id)) then
    raise exception 'not on this todo' using errcode = 'insufficient_privilege';
  end if;
  select * into t from public.todos where id = p_todo_id;
  who := coalesce((select display_name from public.profiles where id = auth.uid()), 'Someone');

  insert into public.todo_entries (todo_id, author_id, author_name, body)
  values (p_todo_id, auth.uid(), who, private.clean_comment(p_body))
  returning id into new_id;

  -- On conflict the email columns are left alone: one email until the person has read this.
  insert into public.notifications as n
    (user_id, kind, todo_id, actor_name, todo_title, email_due_at, comment_count, actor_names, first_entry_id)
  select person.id, 'commented', p_todo_id, who, t.title, now() + interval '30 seconds', 1, array[who], new_id
  from (
    select t.owner_id as id
    union
    select user_id from public.todo_members where todo_id = p_todo_id and ended_at is null
  ) person
  where person.id <> auth.uid()
  order by person.id
  on conflict (user_id, todo_id) where kind = 'commented' and read_at is null do update set
    comment_count = n.comment_count + 1,
    actor_name = excluded.actor_name,
    actor_names = case when excluded.actor_name = any (n.actor_names) then n.actor_names else n.actor_names || excluded.actor_name end,
    todo_title = excluded.todo_title,
    updated_at = clock_timestamp();

  return new_id;
end;
$$;

create function public.edit_comment(p_id bigint, p_body text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  body_now text := private.clean_comment(p_body);
  e public.todo_entries;
begin
  select * into e from public.todo_entries where id = p_id and deleted_at is null for update;
  if not found or e.author_id is distinct from auth.uid() or auth.uid() is null
     or not (private.owns_todo(e.todo_id) or private.is_recipient(e.todo_id)) then
    return false;
  end if;
  if e.body <> body_now then
    update public.todo_entries set body = body_now, edited_at = now() where id = p_id;
  end if;
  return true;
end;
$$;

create function public.delete_comment(p_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  e public.todo_entries;
begin
  select * into e from public.todo_entries where id = p_id and deleted_at is null for update;
  if not found or auth.uid() is null
     or not (private.owns_todo(e.todo_id) or (e.author_id = auth.uid() and private.is_recipient(e.todo_id))) then
    return false;
  end if;
  update public.todo_entries set body = null, deleted_at = now() where id = p_id;

  -- Unread notifications that counted this comment count one fewer, and go at zero.
  delete from public.notifications
  where kind = 'commented' and todo_id = e.todo_id and read_at is null
    and first_entry_id <= p_id and user_id is distinct from e.author_id and comment_count <= 1;
  update public.notifications set comment_count = comment_count - 1
  where kind = 'commented' and todo_id = e.todo_id and read_at is null
    and first_entry_id <= p_id and user_id is distinct from e.author_id;
  return true;
end;
$$;

-- Called while someone is looking at the todo. RLS already limits this to their own rows.
create function public.mark_comments_read(p_todo_id uuid) returns integer
language sql security invoker set search_path = '' as $$
  with seen as (
    update public.notifications set read_at = now()
    where todo_id = p_todo_id and kind = 'commented' and read_at is null and user_id = auth.uid()
    returning 1
  )
  select count(*)::integer from seen;
$$;

revoke all on function private.clean_comment(text) from public, anon, authenticated;
revoke all on function public.add_comment(uuid, text), public.edit_comment(bigint, text),
  public.delete_comment(bigint), public.mark_comments_read(uuid) from public, anon;
grant execute on function public.add_comment(uuid, text), public.edit_comment(bigint, text),
  public.delete_comment(bigint), public.mark_comments_read(uuid) to authenticated;

-- Comment emails say how many and from whom, so claiming returns both.
drop function public.claim_due_emails(integer);
create function public.claim_due_emails(p_limit integer default 20)
returns table (id bigint, kind text, actor_name text, todo_id uuid, todo_title text, email text, comment_count integer, actor_names text[])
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
    returning n.id, n.kind, n.actor_name, n.todo_id, n.todo_title, u.email::text, n.comment_count, n.actor_names;
end;
$$;

revoke all on function public.claim_due_emails(integer) from public, anon, authenticated;
grant execute on function public.claim_due_emails(integer) to service_role;
