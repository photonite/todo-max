-- Someone invited to a todo by email who already has an account is told in the app, and can accept from the notification.
alter table public.notifications add column todo_invite_id uuid references public.todo_invites (id) on delete set null;

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'accepted', 'left', 'invite_declined', 'started', 'done_by_recipient', 'reopened_by_recipient',
  'done_by_owner', 'reopened_by_owner', 'revoked', 'deleted', 'commented',
  'subtask_added', 'assigned', 'attached', 'board_joined', 'board_left', 'board_invited', 'todo_invited'
));

create function private.notify_todo_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  invitee uuid;
  todo_title text;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null then return null; end if;
    select u.id into invitee from auth.users u
      where u.email_confirmed_at is not null
        and private.canonical_email(u.email) = private.canonical_email(new.invited_email)
      limit 1;
    if invitee is null or invitee = auth.uid() then return null; end if;
    select title into todo_title from public.todos where id = new.todo_id;
    insert into public.notifications (user_id, kind, todo_id, todo_invite_id, actor_name, todo_title)
    values (
      invitee, 'todo_invited', new.todo_id, new.id,
      coalesce((select display_name from public.profiles where id = auth.uid()), 'Someone'),
      coalesce(todo_title, '')
    );
  elsif (new.accepted_at is not null or new.declined_at is not null or new.revoked_at is not null)
    and old.accepted_at is null and old.declined_at is null and old.revoked_at is null then
    -- Once the invitation is settled the notification is only news: nothing is left to accept.
    update public.notifications set todo_invite_id = null where todo_invite_id = new.id;
  end if;
  return null;
end;
$$;

create trigger todo_invites_notify_invitee
  after insert or update on public.todo_invites
  for each row execute function private.notify_todo_invite();

create function public.accept_todo_invite(p_invite_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  i public.todo_invites;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into i from public.todo_invites where id = p_invite_id;
  if not found or i.accepted_at is not null or i.declined_at is not null or i.revoked_at is not null then
    return null;
  end if;
  perform 1 from public.todos where id = i.todo_id for no key update;
  if private.owns_todo(i.todo_id) or not exists (
    select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null
      and private.canonical_email(email) = private.canonical_email(i.invited_email)
  ) then return null; end if;
  update public.todo_invites set accepted_by = auth.uid(), accepted_at = now() where id = i.id;
  if not private.is_direct_recipient(i.todo_id) then
    insert into public.todo_members (todo_id, user_id) values (i.todo_id, auth.uid())
    on conflict (todo_id, user_id) do update set joined_at = now(), ended_at = null, end_reason = null;
    update public.todos set status = 'accepted' where id = i.todo_id and status = 'open' and parent_id is null;
    perform private.log_activity(i.todo_id, 'accepted', p_invite_id => i.id);
  end if;
  return i.todo_id;
end;
$$;

revoke all on function public.accept_todo_invite(uuid) from public, anon;
grant execute on function public.accept_todo_invite(uuid) to authenticated;
