-- An invitation shown in the notifications can be declined there too. The notification goes with it: there is nothing left to say.
create function public.decline_todo_invite(p_invite_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  i public.todo_invites;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into i from public.todo_invites where id = p_invite_id for update;
  if not found or i.accepted_at is not null or i.declined_at is not null or i.revoked_at is not null
    or private.owns_todo(i.todo_id) or not exists (
      select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null
        and private.canonical_email(email) = private.canonical_email(i.invited_email)
    ) then return false; end if;
  delete from public.notifications where todo_invite_id = i.id and user_id = auth.uid();
  update public.todo_invites set declined_at = now() where id = i.id;
  perform private.log_activity(i.todo_id, 'declined', p_invite_id => i.id, p_anonymous => true);
  return true;
end;
$$;

create function public.decline_board_invite(p_invite_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  invitation public.board_invites;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select * into invitation from public.board_invites where id = p_invite_id for update;
  if not found or invitation.accepted_at is not null or invitation.declined_at is not null or invitation.revoked_at is not null
    or not exists (
      select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null
        and private.canonical_email(email) = private.canonical_email(invitation.invited_email)
    ) then return false; end if;
  delete from public.notifications where invite_id = invitation.id and user_id = auth.uid();
  update public.board_invites set declined_at = now() where id = invitation.id;
  return true;
end;
$$;

revoke all on function public.decline_todo_invite(uuid), public.decline_board_invite(uuid) from public, anon;
grant execute on function public.decline_todo_invite(uuid), public.decline_board_invite(uuid) to authenticated;
