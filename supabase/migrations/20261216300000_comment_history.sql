-- Edits and deletions of comments show up in the todo's activity. An edit keeps the
-- text before and after; deleting a comment also erases the text of its edits.

alter table public.todo_activity
  add column entry_id bigint references public.todo_entries (id) on delete set null;
create index todo_activity_entry_idx on public.todo_activity (entry_id) where entry_id is not null;

alter table public.todo_activity drop constraint todo_activity_kind_check;
alter table public.todo_activity add constraint todo_activity_kind_check check (kind in (
  'created', 'renamed', 'due_date', 'description',
  'started', 'done', 'reopened', 'undone',
  'accepted', 'joined', 'left', 'removed',
  'invited', 'withdrew', 'declined',
  'link_on', 'link_replaced', 'link_off',
  'comment_edited', 'comment_deleted'
));

create or replace function private.clean_comment(p_body text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  body text := regexp_replace(replace(coalesce(p_body, ''), E'\r\n', E'\n'), '^\s+|\s+$', '', 'g');
begin
  -- Zero-width characters would otherwise make a comment that looks empty.
  if char_length(body) not between 1 and 2000
     or regexp_replace(body, '[\s\u00AD\u200B-\u200F\u2060-\u2064\uFE0F\uFEFF]', '', 'g') = '' then
    raise exception 'a comment is 1 to 2000 characters' using errcode = 'check_violation';
  end if;
  return body;
end;
$$;

create or replace function public.edit_comment(p_id bigint, p_body text) returns boolean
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
    insert into public.todo_activity (todo_id, kind, actor_id, actor_name, entry_id, previous, next)
    values (e.todo_id, 'comment_edited', auth.uid(),
      (select display_name from public.profiles where id = auth.uid()), p_id, e.body, body_now);
  end if;
  return true;
end;
$$;

create or replace function public.delete_comment(p_id bigint) returns boolean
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
