-- Subtasks and assignees. A subtask is a todo with a parent. You are on a todo if you
-- own or joined it, or are on the todo above it.

alter table public.todos add column parent_id uuid references public.todos (id) on delete cascade;
create index todos_parent_idx on public.todos (parent_id) where parent_id is not null;

-- parent_id is left out of every grant. Someone invited to a subtask must not learn that
-- it has a parent, so clients only get the link through todo_overview(), and only
-- create one through add_subtask().
revoke select, insert, update on public.todos from anon, authenticated;
grant select (id, owner_id, title, description, description_version, due_date, status, color, paper, created_at, updated_at)
  on public.todos to authenticated;
grant insert (id, owner_id, title, description, description_version, due_date, status, color, paper, created_at, updated_at)
  on public.todos to authenticated;
grant update (id, owner_id, title, description, description_version, due_date, status, color, paper, created_at, updated_at)
  on public.todos to authenticated;

-- Not in the Realtime publication: a DELETE event goes to every subscriber with the
-- primary key, which here would say who was unassigned from what. Changes reach
-- clients through the activity entry each one writes.
create table public.todo_assignees (
  todo_id uuid not null references public.todos (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (todo_id, user_id)
);
create index todo_assignees_user_idx on public.todo_assignees (user_id);

-- Who is on what ------------------------------------------------------------------------

-- A todo and everything above it. Bounded, though parent_id never changes so it cannot loop.
create function private.lineage(p_todo_id uuid) returns table (id uuid, owner_id uuid, depth integer)
language sql stable security definer set search_path = '' as $$
  with recursive up as (
    select t.id, t.owner_id, t.parent_id, 1 as depth from public.todos t where t.id = p_todo_id
    union all
    select t.id, t.owner_id, t.parent_id, up.depth + 1
    from public.todos t join up on t.id = up.parent_id
    where up.depth < 20
  )
  select up.id, up.owner_id, up.depth from up;
$$;

-- A todo and everything under it.
create function private.subtree(p_todo_id uuid) returns table (id uuid, depth integer)
language sql stable security definer set search_path = '' as $$
  with recursive down as (
    select t.id, 1 as depth from public.todos t where t.id = p_todo_id
    union all
    select t.id, down.depth + 1
    from public.todos t join down on t.parent_id = down.id
    where down.depth < 20
  )
  select down.id, down.depth from down;
$$;

create function private.people_on(p_todo_id uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select l.owner_id from private.lineage(p_todo_id) l
  union
  select m.user_id
  from private.lineage(p_todo_id) l join public.todo_members m on m.todo_id = l.id
  where m.ended_at is null;
$$;

create or replace function private.is_recipient(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null
    and not exists (select 1 from public.todos where id = p_todo_id and owner_id = auth.uid())
    and exists (select 1 from private.people_on(p_todo_id) p where p = auth.uid());
$$;

-- Renaming, the due date, deleting and inviting: the owner, and owners of anything above.
create function private.manages_todo(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.lineage(p_todo_id) l where l.owner_id = auth.uid());
$$;

create function private.removed_from(p_todo_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.lineage(p_todo_id) l join public.todo_members m on m.todo_id = l.id
    where m.user_id = auth.uid() and m.end_reason = 'removed'
  );
$$;

-- Two people are on some todo together exactly when a todo one of them is directly on
-- is above, or the same as, a todo the other is directly on.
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
  );
$$;

revoke all on function private.lineage(uuid), private.subtree(uuid), private.people_on(uuid),
  private.manages_todo(uuid), private.removed_from(uuid) from public, anon, authenticated;
grant execute on function private.manages_todo(uuid) to authenticated;

-- Policies ------------------------------------------------------------------------------

drop policy "owners update their todos" on public.todos;
create policy "managers update todos" on public.todos
  for update to authenticated
  using (private.manages_todo(id)) with check (private.manages_todo(id));
drop policy "owners delete their todos" on public.todos;
create policy "managers delete todos" on public.todos
  for delete to authenticated using (private.manages_todo(id));

drop policy "owners read invites" on public.todo_invites;
create policy "managers read invites" on public.todo_invites
  for select to authenticated using (private.manages_todo(todo_id));
drop policy "owners read links" on public.todo_links;
create policy "managers read links" on public.todo_links
  for select to authenticated using (private.manages_todo(todo_id));

revoke all on public.todo_assignees from anon, authenticated;
grant select on public.todo_assignees to authenticated;
alter table public.todo_assignees enable row level security;
create policy "people on a todo read its assignees" on public.todo_assignees
  for select to authenticated
  using (private.owns_todo(todo_id) or private.is_recipient(todo_id));

-- What a client needs beyond the todos themselves: who is on each todo it can see, and
-- the parent, when it can see that too. "No parent" and "a parent you can't see" are
-- the same null.
create function public.todo_overview()
returns table (todo_id uuid, parent_id uuid, people uuid[], manages boolean)
language sql stable security definer set search_path = '' as $$
  with mine as (
    select id from public.todos where owner_id = auth.uid()
    union
    select todo_id from public.todo_members where user_id = auth.uid() and ended_at is null
  ), visible as (
    select distinct s.id from mine cross join lateral private.subtree(mine.id) s
  )
  select t.id,
    case when exists (select 1 from visible v where v.id = t.parent_id) then t.parent_id end,
    array(select p from private.people_on(t.id) p),
    private.manages_todo(t.id)
  from visible v join public.todos t on t.id = v.id;
$$;
revoke all on function public.todo_overview() from public, anon;
grant execute on function public.todo_overview() to authenticated;

-- Creating a subtask ----------------------------------------------------------------------

create function public.add_subtask(p_parent_id uuid, p_title text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  parent public.todos;
  new_id uuid;
begin
  select * into parent from public.todos where id = p_parent_id for no key update;
  if not found or not (private.owns_todo(p_parent_id) or private.is_recipient(p_parent_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if (select count(*) from private.lineage(p_parent_id)) >= 10 then
    raise exception 'subtasks can be nested 10 levels deep' using errcode = '23514';
  end if;
  insert into public.todos (owner_id, parent_id, title, color, paper)
  values (auth.uid(), p_parent_id, btrim(p_title, E' \t\n\r'), parent.color, parent.paper)
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.add_subtask(uuid, text) from public, anon;
grant execute on function public.add_subtask(uuid, text) to authenticated;

create function private.spread_look() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.todos t set color = new.color, paper = new.paper
  from private.subtree(new.id) s
  where t.id = s.id and s.depth > 1;
  return null;
end;
$$;
create trigger todos_spread_look
  after update of color, paper on public.todos
  for each row when (new.parent_id is null and (old.color, old.paper) is distinct from (new.color, new.paper))
  execute function private.spread_look();

-- Status ----------------------------------------------------------------------------------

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

  -- A todo only changes hands when its owner leaves the todo above it.
  if new.owner_id is distinct from old.owner_id and coalesce(current_setting('todo_max.handover', true), '') <> 'on' then
    raise exception 'the owner of a todo cannot be changed' using errcode = '42501';
  end if;
  if new.parent_id is distinct from old.parent_id then
    raise exception 'a todo cannot be moved' using errcode = '42501';
  end if;
  -- A subtask wears the look of the todo at the top; only spread_look sets it.
  if new.parent_id is not null and pg_trigger_depth() = 1
     and (new.color, new.paper) is distinct from (old.color, old.paper) then
    raise exception 'a subtask has the color and paper of its todo' using errcode = '42501';
  end if;

  new.description_version := old.description_version
    + case when new.description is distinct from old.description then 1 else 0 end;

  if new.status is distinct from old.status and not private.is_undo(new.id) then
    if new.parent_id is not null then
      allowed := new.status in ('open', 'in_progress', 'done');
    elsif not exists (select 1 from public.todo_members where todo_id = new.id and ended_at is null) then
      allowed := new.status = 'done' or (new.status = 'open' and old.status <> 'open');
    else
      allowed := case
        when old.status = 'open' and new.status = 'accepted' then true
        when old.status = 'accepted' and new.status = 'in_progress' then
          exists (select 1 from public.todo_members where todo_id = new.id and user_id = auth.uid() and ended_at is null)
          or exists (select 1 from public.todo_assignees where todo_id = new.id and user_id = auth.uid())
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

create or replace function public.undo_complete(p_todo_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  c private.completions;
  t public.todos;
  has_members boolean;
begin
  if auth.uid() is null then return false; end if;
  select * into t from public.todos where id = p_todo_id and status = 'done' for no key update;
  if not found then return false; end if;
  if not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id)) then return false; end if;

  update private.completions set undoing = true
  where todo_id = p_todo_id and actor = auth.uid() and completed_at > now() - interval '30 seconds'
  returning * into c;
  if not found then return false; end if;

  -- People may have joined or left since: keep the status consistent with who is on it now.
  select exists (select 1 from public.todo_members where todo_id = p_todo_id and ended_at is null) into has_members;
  update public.todos set status = case
    when t.parent_id is not null then c.previous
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

-- Activity --------------------------------------------------------------------------------

alter table public.todo_activity drop constraint todo_activity_kind_check;
alter table public.todo_activity add constraint todo_activity_kind_check check (kind in (
  'created', 'renamed', 'due_date', 'description',
  'started', 'done', 'reopened', 'undone',
  'accepted', 'joined', 'left', 'removed',
  'invited', 'withdrew', 'declined',
  'link_on', 'link_replaced', 'link_off',
  'comment_edited', 'comment_deleted',
  'subtask_added', 'subtask_done', 'subtask_reopened', 'subtask_deleted',
  'assigned', 'unassigned'
));

create or replace function private.log_todo_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform private.log_activity(new.id, 'created');
    if new.parent_id is not null then
      perform private.log_activity(new.parent_id, 'subtask_added', p_next => new.title);
    end if;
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
    elsif new.status = 'in_progress' then
      perform private.log_activity(new.id, 'started');
    end if;
    if new.parent_id is not null and new.status = 'done' then
      perform private.log_activity(new.parent_id, 'subtask_done', p_next => new.title);
    elsif new.parent_id is not null and old.status = 'done' then
      perform private.log_activity(new.parent_id, 'subtask_reopened', p_next => new.title);
    end if;
  end if;
  return null;
end;
$$;

-- Notifications ---------------------------------------------------------------------------

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'accepted', 'left', 'invite_declined', 'started', 'done_by_recipient', 'reopened_by_recipient',
  'done_by_owner', 'reopened_by_owner', 'revoked', 'deleted', 'commented',
  'subtask_added', 'assigned'
));

create function private.notify_subtask_added() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify(p, 'subtask_added', new.id, new.title, false)
    from private.people_on(new.parent_id) p;
  return null;
end;
$$;
create trigger todos_notify_subtask
  after insert on public.todos
  for each row when (new.parent_id is not null)
  execute function private.notify_subtask_added();

create or replace function private.notify_member_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t public.todos;
begin
  select * into t from public.todos where id = new.todo_id;
  if not found then return null; end if;

  if new.ended_at is null and (tg_op = 'INSERT' or old.ended_at is not null) then
    perform private.notify(p, 'accepted', t.id, t.title, false) from private.people_on(t.id) p;
  elsif tg_op = 'UPDATE' and old.ended_at is null and new.end_reason = 'left' then
    perform private.notify(t.owner_id, 'left', t.id, t.title, false);
  elsif tg_op = 'UPDATE' and old.ended_at is null and new.end_reason = 'removed' then
    perform private.notify(new.user_id, 'revoked', t.id, t.title, false);
  end if;
  return null;
end;
$$;

create or replace function private.notify_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  by_owner boolean := auth.uid() is not distinct from new.owner_id;
  parent_owner uuid;
  kind text;
  person uuid;
begin
  -- Taking back a mis-tap is not news.
  if private.is_undo(new.id) then return null; end if;
  -- open -> accepted is reported by the membership trigger.
  kind := case
    when new.status = 'in_progress' and (old.status = 'accepted' or (new.parent_id is not null and old.status = 'open')) then 'started'
    when new.status = 'done' then case when by_owner then 'done_by_owner' else 'done_by_recipient' end
    when old.status = 'done' and new.status <> 'done' then case when by_owner then 'reopened_by_owner' else 'reopened_by_recipient' end
  end;
  if kind is null then return null; end if;
  if new.parent_id is null
     and not exists (select 1 from public.todo_members where todo_id = new.id and ended_at is null) then
    return null;
  end if;
  select owner_id into parent_owner from public.todos where id = new.parent_id;

  for person in select p from private.people_on(new.id) p loop
    perform private.notify(person, kind, new.id, new.title,
      case when new.parent_id is null then
        (kind = 'done_by_recipient' and person = new.owner_id) or (kind = 'reopened_by_owner' and person <> new.owner_id)
      else
        -- A finished subtask is emailed to whoever added it and whoever owns the todo it is in.
        kind in ('done_by_owner', 'done_by_recipient') and person in (new.owner_id, parent_owner)
      end);
  end loop;
  return null;
end;
$$;

-- When a whole tree goes, the todo above is already gone by the time a subtask's turn
-- comes, so only people invited to that subtask itself are told about it.
create or replace function private.notify_todo_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.parent_id is not null and exists (select 1 from public.todos where id = old.parent_id) then
    perform private.log_activity(old.parent_id, 'subtask_deleted', p_next => old.title);
    perform private.notify(p, 'deleted', null, old.title, false) from private.people_on(old.id) p;
  else
    perform private.notify(user_id, 'deleted', null, old.title, false)
      from public.todo_members where todo_id = old.id and ended_at is null;
  end if;
  return old;
end;
$$;

create or replace function public.add_comment(p_todo_id uuid, p_body text) returns bigint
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
  select person, 'commented', p_todo_id, who, t.title, now() + interval '30 seconds', 1, array[who], new_id
  from private.people_on(p_todo_id) person
  where person <> auth.uid()
  order by person
  on conflict (user_id, todo_id) where kind = 'commented' and read_at is null do update set
    comment_count = n.comment_count + 1,
    actor_name = excluded.actor_name,
    actor_names = case when excluded.actor_name = any (n.actor_names) then n.actor_names else n.actor_names || excluded.actor_name end,
    todo_title = excluded.todo_title,
    updated_at = clock_timestamp();

  return new_id;
end;
$$;

create or replace function public.delete_comment(p_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  e public.todo_entries;
begin
  select * into e from public.todo_entries where id = p_id and deleted_at is null for update;
  if not found or auth.uid() is null
     or not (private.manages_todo(e.todo_id) or (e.author_id = auth.uid() and private.is_recipient(e.todo_id))) then
    return false;
  end if;
  update public.todo_entries set body = null, deleted_at = now() where id = p_id;
  update public.todo_activity set previous = null, next = null where entry_id = p_id;
  insert into public.todo_activity (todo_id, kind, actor_id, actor_name, entry_id, subject_id, subject_name)
  values (e.todo_id, 'comment_deleted', auth.uid(),
    (select display_name from public.profiles where id = auth.uid()), p_id, e.author_id, e.author_name);

  delete from public.notifications
  where kind = 'commented' and todo_id = e.todo_id and read_at is null
    and first_entry_id <= p_id and user_id is distinct from e.author_id and comment_count <= 1;
  update public.notifications set comment_count = comment_count - 1
  where kind = 'commented' and todo_id = e.todo_id and read_at is null
    and first_entry_id <= p_id and user_id is distinct from e.author_id;
  return true;
end;
$$;

create or replace function public.claim_due_emails(p_limit integer default 20)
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
    or (n.kind in ('done_by_recipient', 'done_by_owner', 'reopened_by_owner') and exists (
      select 1 from public.notifications newer
      where newer.todo_id = n.todo_id and newer.user_id = n.user_id and newer.id > n.id
        and newer.kind in ('done_by_recipient', 'done_by_owner', 'reopened_by_recipient', 'reopened_by_owner')
    ))
    or not exists (
      select 1 from public.todos t
      where t.id = n.todo_id
        and n.user_id in (select private.people_on(t.id))
        and not (n.kind in ('done_by_recipient', 'done_by_owner') and t.status <> 'done')
        and not (n.kind = 'reopened_by_owner' and t.status = 'done')
        and not (n.kind = 'assigned' and not exists (
          select 1 from public.todo_assignees a where a.todo_id = t.id and a.user_id = n.user_id))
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

-- Assigning -------------------------------------------------------------------------------

create function public.assign_todo(p_todo_id uuid, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id))
     or not exists (select 1 from private.people_on(p_todo_id) p where p = p_user_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.todo_assignees (todo_id, user_id) values (p_todo_id, p_user_id) on conflict do nothing;
  if found then
    perform private.log_activity(p_todo_id, 'assigned', p_subject_id => p_user_id);
    perform private.notify(p_user_id, 'assigned', t.id, t.title, true) from public.todos t where t.id = p_todo_id;
  end if;
end;
$$;

create function public.unassign_todo(p_todo_id uuid, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.todo_assignees where todo_id = p_todo_id and user_id = p_user_id;
  if found then
    perform private.log_activity(p_todo_id, 'unassigned', p_subject_id => p_user_id);
  end if;
end;
$$;

revoke all on function public.assign_todo(uuid, uuid), public.unassign_todo(uuid, uuid) from public, anon;
grant execute on function public.assign_todo(uuid, uuid), public.unassign_todo(uuid, uuid) to authenticated;

-- Sharing ---------------------------------------------------------------------------------

-- The address is remembered for whoever typed it, which for a subtask need not be its owner.
create or replace function private.remember_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.invite_contacts (owner_id, canonical, email, last_invited_at)
  select coalesce(auth.uid(), owner_id), private.canonical_email(new.invited_email), new.invited_email, clock_timestamp()
  from public.todos where id = new.todo_id
  on conflict (owner_id, canonical)
    do update set email = excluded.email, last_invited_at = excluded.last_invited_at;
  return null;
end;
$$;

create or replace function public.invite_to_todo(p_todo_id uuid, p_email text, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not private.manages_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;

  if exists (
    select 1 from auth.users u
    where u.email_confirmed_at is not null
      and private.canonical_email(u.email) = private.canonical_email(p_email)
      and u.id in (select private.people_on(p_todo_id))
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

create or replace function public.claim_invite_email(p_invite_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  address text;
begin
  if auth.uid() is null then return jsonb_build_object('status', 'refused'); end if;
  perform pg_advisory_xact_lock(hashtextextended('invite-email:' || auth.uid()::text, 0));

  select i.invited_email into address
  from public.todo_invites i
  where i.id = p_invite_id and private.manages_todo(i.todo_id)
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

create or replace function public.withdraw_invite(p_invite_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  tid uuid;
  was_declined boolean;
begin
  select todo_id into tid from public.todo_invites where id = p_invite_id;
  if tid is null or not private.manages_todo(tid) then raise exception 'not allowed' using errcode = '42501'; end if;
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
  if not private.manages_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;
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
  if not private.manages_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.todo_links set revoked_at = now() where todo_id = p_todo_id and revoked_at is null;
  if found then
    perform private.log_activity(p_todo_id, 'link_off');
  end if;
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
    if private.removed_from(t.id) then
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

-- Leaving and removal ---------------------------------------------------------------------

-- After someone stops being a member of p_todo_id: what they owned under it goes to its
-- owner, and they are no longer assigned anything they can no longer see.
create function private.settle_departure(p_todo_id uuid, p_user_id uuid) returns void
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
    and p_user_id not in (select private.people_on(a.todo_id));
end;
$$;
revoke all on function private.settle_departure(uuid, uuid) from public, anon, authenticated;

create or replace function public.remove_member(p_todo_id uuid, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not private.manages_todo(p_todo_id) then raise exception 'not allowed' using errcode = '42501'; end if;

  update public.todo_members set ended_at = now(), end_reason = 'removed'
  where todo_id = p_todo_id and user_id = p_user_id and (ended_at is null or end_reason = 'left');
  if found then
    perform private.log_activity(p_todo_id, 'removed', p_subject_id => p_user_id);
    perform private.settle_departure(p_todo_id, p_user_id);
  end if;
  -- An invite sent before the removal must not be a way back in. A new one is.
  update public.todo_invites i set revoked_at = now()
  from auth.users u, private.subtree(p_todo_id) s
  where u.id = p_user_id and i.todo_id = s.id and i.accepted_at is null and i.revoked_at is null
    and private.canonical_email(i.invited_email) = private.canonical_email(u.email);
  update public.todos set status = 'open'
  where id = p_todo_id and parent_id is null and status in ('accepted', 'in_progress')
    and not exists (select 1 from public.todo_members where todo_id = p_todo_id and ended_at is null);
end;
$$;

create or replace function public.leave_todo(p_todo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;

  update public.todo_members set ended_at = now(), end_reason = 'left'
  where todo_id = p_todo_id and user_id = auth.uid() and ended_at is null;
  -- Being on a subtask through the todo above it is not something to leave from here.
  if not found then raise exception 'not allowed' using errcode = '42501'; end if;

  perform private.log_activity(p_todo_id, 'left');
  perform private.settle_departure(p_todo_id, auth.uid());
  update public.todos set status = 'open'
  where id = p_todo_id and parent_id is null and status in ('accepted', 'in_progress')
    and not exists (select 1 from public.todo_members where todo_id = p_todo_id and ended_at is null);
end;
$$;

-- A client can't always tell that a todo is a subtask (someone invited in the middle
-- can't see its parent), so "reopen as accepted" means "reopen as open" on one.
create or replace function public.set_todo_status(p_todo_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  if not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.todos
    set status = case when parent_id is not null and p_status = 'accepted' then 'open' else p_status end
    where id = p_todo_id;
end;
$$;

-- A todo can't be finished before its subtasks. Checking the direct ones is enough:
-- each of those could only be finished after its own.
create function private.require_subtasks_done() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.todos where parent_id = new.id and status <> 'done') then
    raise exception 'its subtasks are not all done' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger todos_require_subtasks_done
  before update of status on public.todos
  for each row when (new.status = 'done' and old.status <> 'done')
  execute function private.require_subtasks_done();

-- And the other way round: unfinished work appearing under a finished todo reopens it.
-- The update fires this trigger again, one level up.
create function private.reopen_parent() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Lock first, so a completion of the parent that is still in flight is seen.
  perform 1 from public.todos where id = new.parent_id for no key update;
  update public.todos p set status = case
      when p.parent_id is null
        and exists (select 1 from public.todo_members m where m.todo_id = p.id and m.ended_at is null) then 'accepted'
      else 'open'
    end
  where p.id = new.parent_id and p.status = 'done';
  return null;
end;
$$;
create trigger todos_reopen_parent_on_insert
  after insert on public.todos
  for each row when (new.parent_id is not null and new.status <> 'done')
  execute function private.reopen_parent();
create trigger todos_reopen_parent_on_update
  after update of status on public.todos
  for each row when (new.parent_id is not null and old.status = 'done' and new.status <> 'done')
  execute function private.reopen_parent();
