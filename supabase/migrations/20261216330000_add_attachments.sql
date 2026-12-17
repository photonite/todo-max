-- Named links a todo holds. Written only through add_attachment and remove_attachment.
create table public.todo_attachments (
  id uuid primary key default gen_random_uuid(),
  todo_id uuid not null references public.todos (id) on delete cascade,
  added_by uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 1 and 200),
  url text not null check (char_length(url) <= 2048 and url ~* '^https?://[^/\s]+[^\s]*$'),
  created_at timestamptz not null default clock_timestamp()
);
create index todo_attachments_todo_idx on public.todo_attachments (todo_id);
alter table public.todo_attachments enable row level security;
revoke all on public.todo_attachments from anon, authenticated;
grant select on public.todo_attachments to authenticated;
create policy "people on the todo read its attachments" on public.todo_attachments
  for select to authenticated using (private.owns_todo(todo_id) or private.is_recipient(todo_id));
-- Not in the Realtime publication: clients refresh on the activity row each change writes.

alter table public.todo_activity drop constraint todo_activity_kind_check;
alter table public.todo_activity add constraint todo_activity_kind_check check (kind in (
  'created', 'renamed', 'due_date', 'description',
  'started', 'done', 'reopened', 'undone',
  'accepted', 'joined', 'left', 'removed',
  'invited', 'withdrew', 'declined',
  'link_on', 'link_replaced', 'link_off',
  'comment_edited', 'comment_deleted',
  'subtask_added', 'subtask_done', 'subtask_reopened', 'subtask_deleted',
  'assigned', 'unassigned', 'attached', 'detached'
));

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'accepted', 'left', 'invite_declined', 'started', 'done_by_recipient', 'reopened_by_recipient',
  'done_by_owner', 'reopened_by_owner', 'revoked', 'deleted', 'commented',
  'subtask_added', 'assigned', 'attached'
));

create function public.add_attachment(p_todo_id uuid, p_name text, p_url text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  t public.todos;
  new_id uuid;
begin
  select * into t from public.todos where id = p_todo_id for no key update;
  if not found or not (private.owns_todo(p_todo_id) or private.is_recipient(p_todo_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if (select count(*) from public.todo_attachments where todo_id = p_todo_id) >= 20 then
    raise exception 'a todo can have 20 attachments' using errcode = '54000';
  end if;
  insert into public.todo_attachments (todo_id, added_by, name, url)
  values (p_todo_id, auth.uid(), btrim(p_name, E' \t\n\r'), p_url)
  returning id into new_id;
  -- The id goes with the name, so removing the attachment can find this row and clear it.
  perform private.log_activity(p_todo_id, 'attached', new_id::text, btrim(p_name, E' \t\n\r'));
  -- Without the name: a notification outlives the attachment.
  perform private.notify(person, 'attached', t.id, t.title, false)
  from private.people_on(p_todo_id) person where person <> auth.uid();
  return new_id;
end;
$$;

create function public.remove_attachment(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  a public.todo_attachments;
begin
  select * into a from public.todo_attachments where id = p_id;
  if not found then return false; end if;
  perform 1 from public.todos where id = a.todo_id for no key update;
  if not (private.manages_todo(a.todo_id)
    or (a.added_by = auth.uid() and private.is_recipient(a.todo_id))) then
    return false;
  end if;
  delete from public.todo_attachments where id = p_id;
  if not found then return false; end if;
  update public.todo_activity set next = null
  where todo_id = a.todo_id and kind = 'attached' and previous = p_id::text;
  perform private.log_activity(a.todo_id, 'detached');
  return true;
end;
$$;

revoke all on function public.add_attachment(uuid, text, text), public.remove_attachment(uuid) from public, anon;
grant execute on function public.add_attachment(uuid, text, text), public.remove_attachment(uuid) to authenticated;
