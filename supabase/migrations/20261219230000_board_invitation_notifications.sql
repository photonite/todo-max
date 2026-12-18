-- Someone invited to a board by email who already has an account is told in the app, and can join from the notification.
alter table public.notifications add column invite_id uuid references public.board_invites (id) on delete set null;

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'accepted', 'left', 'invite_declined', 'started', 'done_by_recipient', 'reopened_by_recipient',
  'done_by_owner', 'reopened_by_owner', 'revoked', 'deleted', 'commented',
  'subtask_added', 'assigned', 'attached', 'board_joined', 'board_left', 'board_invited'
));

create function private.notify_board_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  invitee uuid;
  board_name text;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null then return null; end if;
    select u.id into invitee from auth.users u
      where u.email_confirmed_at is not null
        and private.canonical_email(u.email) = private.canonical_email(new.invited_email)
      limit 1;
    if invitee is null or invitee = auth.uid() then return null; end if;
    select name into board_name from public.boards where id = new.board_id;
    insert into public.notifications (user_id, kind, board_id, invite_id, actor_name, todo_title)
    values (
      invitee, 'board_invited', new.board_id, new.id,
      coalesce((select display_name from public.profiles where id = auth.uid()), 'Someone'),
      coalesce(board_name, '')
    );
  elsif (new.accepted_at is not null or new.declined_at is not null or new.revoked_at is not null)
    and old.accepted_at is null and old.declined_at is null and old.revoked_at is null then
    -- Once the invitation is settled the notification is only news: nothing is left to accept.
    update public.notifications set invite_id = null where invite_id = new.id;
  end if;
  return null;
end;
$$;

create trigger board_invites_notify
  after insert or update on public.board_invites
  for each row execute function private.notify_board_invite();

create function public.accept_board_invite(p_invite_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  invitation public.board_invites;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into invitation from public.board_invites where id = p_invite_id;
  if not found or invitation.accepted_at is not null or invitation.declined_at is not null or invitation.revoked_at is not null then
    return null;
  end if;
  perform 1 from public.boards where id = invitation.board_id for no key update;
  if not exists (
    select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null
      and private.canonical_email(email) = private.canonical_email(invitation.invited_email)
  ) then return null; end if;
  update public.board_invites set accepted_by = auth.uid(), accepted_at = now() where id = invitation.id;
  if private.board_role(invitation.board_id) is null then
    insert into public.board_members (board_id, user_id) values (invitation.board_id, auth.uid())
    on conflict (board_id, user_id) do update
      set role = 'member', joined_at = now(), ended_at = null, end_reason = null;
  end if;
  return invitation.board_id;
end;
$$;

revoke all on function public.accept_board_invite(uuid) from public, anon;
grant execute on function public.accept_board_invite(uuid) to authenticated;
