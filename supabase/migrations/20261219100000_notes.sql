-- A card is a todo or a note. A note is kept, not finished: it has no status and no due date, and nobody
-- is assigned to it. It has everything else a card has, and cards of either kind can hold cards of either kind.

alter table public.todos add column kind text not null default 'todo' check (kind in ('todo', 'note'));
-- Every card that exists is a todo, so it keeps its status. The trigger below gives a new todo its 'open'.
alter table public.todos alter column status drop not null;
alter table public.todos alter column status drop default;
alter table public.todos add constraint todos_kind_status_check check ((kind = 'todo') = (status is not null));
alter table public.todos add constraint todos_kind_due_check check (kind = 'todo' or due_date is null);

-- A client can read and create a card with its kind, but changes it only through set_card_kind().
grant select (kind) on public.todos to authenticated;
grant insert (kind) on public.todos to authenticated;

-- Guard ---------------------------------------------------------------------------------------

create or replace function private.guard_todo() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  allowed boolean;
begin
  if tg_op = 'INSERT' then
    -- A note has no status; a todo starts open unless it is made done.
    new.status := case when new.kind = 'note' then null else coalesce(new.status, 'open') end;
    if new.status is not null and new.status not in ('open', 'done') then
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
  if new.kind is distinct from old.kind and coalesce(current_setting('todo_max.kind_change', true), '') <> 'on' then
    raise exception 'the kind of a card changes through set_card_kind' using errcode = '42501';
  end if;
  -- A subtask wears the look of the todo at the top; only spread_look sets it.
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

-- Changing the kind -----------------------------------------------------------------------------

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
  'kind_changed'
));

-- Becoming a note drops what a note does not have, so the log must not say the todo was reopened or its date cleared as news.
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
  if new.due_date is distinct from old.due_date and new.kind = old.kind then
    perform private.log_activity(new.id, 'due_date', old.due_date::text, new.due_date::text);
  end if;
  if new.description is distinct from old.description then
    perform private.log_activity(new.id, 'description', old.description, new.description);
  end if;

  if new.kind = old.kind and new.status is distinct from old.status then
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

-- A change of kind is not a status change either, so nobody is told a todo was reopened.
create or replace function private.notify_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  by_owner boolean := auth.uid() is not distinct from new.owner_id;
  parent_owner uuid;
  kind text;
  person uuid;
begin
  if new.kind <> old.kind then return null; end if;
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

create function public.set_card_kind(p_todo_id uuid, p_kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  card public.todos;
begin
  if p_kind not in ('todo', 'note') then
    raise exception 'unknown kind' using errcode = '22023';
  end if;
  select * into card from public.todos where id = p_todo_id for no key update;
  if not found or not private.manages_todo(p_todo_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if card.kind = p_kind then return; end if;

  perform set_config('todo_max.kind_change', 'on', true);
  if p_kind = 'todo' then
    update public.todos set kind = 'todo', status = 'open' where id = p_todo_id;
  else
    delete from public.todo_assignees where todo_id = p_todo_id;
    delete from public.todo_invite_assignees where todo_id = p_todo_id;
    update public.todos set kind = 'note', status = null, due_date = null where id = p_todo_id;
  end if;
  perform set_config('todo_max.kind_change', '', true);
  perform private.log_activity(p_todo_id, 'kind_changed', card.kind, p_kind);
end;
$$;
revoke all on function public.set_card_kind(uuid, text) from public, anon;
grant execute on function public.set_card_kind(uuid, text) to authenticated;

-- Nobody is assigned to a note ---------------------------------------------------------------------

create function private.refuse_note_assignee() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.todos where id = new.todo_id and kind = 'note') then
    raise exception 'a note cannot be assigned' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger todo_assignees_not_notes before insert on public.todo_assignees
  for each row execute function private.refuse_note_assignee();
create trigger todo_invite_assignees_not_notes before insert on public.todo_invite_assignees
  for each row execute function private.refuse_note_assignee();

-- Adding a card inside another ------------------------------------------------------------------------

drop function public.add_subtask(uuid, text);
create function public.add_subtask(p_parent_id uuid, p_title text, p_kind text default 'todo') returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  parent public.todos;
  new_id uuid;
begin
  if p_kind not in ('todo', 'note') then
    raise exception 'unknown kind' using errcode = '22023';
  end if;
  select * into parent from public.todos where id = p_parent_id for no key update;
  if not found or not (private.owns_todo(p_parent_id) or private.is_recipient(p_parent_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if (select count(*) from private.lineage(p_parent_id)) >= 10 then
    raise exception 'subtasks can be nested 10 levels deep' using errcode = '23514';
  end if;
  insert into public.todos (owner_id, parent_id, kind, title, color, paper)
  values (auth.uid(), p_parent_id, p_kind, btrim(p_title, E' \t\n\r'), parent.color, parent.paper)
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.add_subtask(uuid, text, text) from public, anon;
grant execute on function public.add_subtask(uuid, text, text) to authenticated;
