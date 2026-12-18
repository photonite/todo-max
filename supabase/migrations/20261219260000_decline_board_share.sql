-- Serialize invitation responses with token-based acceptance and other membership changes.
create or replace function public.decline_todo_invite(p_invite_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  tid uuid;
  i public.todo_invites;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select todo_id into tid from public.todo_invites where id = p_invite_id;
  if tid is null then return false; end if;
  perform 1 from public.todos where id = tid for no key update;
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

create or replace function public.decline_board_invite(p_invite_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  bid uuid;
  invitation public.board_invites;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select board_id into bid from public.board_invites where id = p_invite_id;
  if bid is null then return false; end if;
  perform 1 from public.boards where id = bid for no key update;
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

create or replace function public.accept_board_invite(p_invite_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  bid uuid;
  invitation public.board_invites;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select board_id into bid from public.board_invites where id = p_invite_id;
  if bid is null then return null; end if;
  perform 1 from public.boards where id = bid for no key update;
  select * into invitation from public.board_invites where id = p_invite_id;
  if not found or invitation.accepted_at is not null or invitation.declined_at is not null or invitation.revoked_at is not null
    or not exists (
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

create or replace function public.accept_todo_invite(p_invite_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  tid uuid;
  i public.todo_invites;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select todo_id into tid from public.todo_invites where id = p_invite_id;
  if tid is null then return null; end if;
  perform 1 from public.todos where id = tid for no key update;
  select * into i from public.todo_invites where id = p_invite_id;
  if not found or i.accepted_at is not null or i.declined_at is not null or i.revoked_at is not null
    or private.owns_todo(i.todo_id) or not exists (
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

create function public.decline_board_share(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  hash text := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  invite_id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select id into invite_id from public.board_invites where token_hash = hash;
  if invite_id is not null then
    return public.decline_board_invite(invite_id);
  end if;
  -- Leaving a reusable link does not prevent this person or anyone else using it later.
  return public.get_board_share_preview(p_token) ->> 'state' = 'available';
end;
$$;

revoke all on function public.decline_board_share(text) from public, anon;
grant execute on function public.decline_board_share(text) to authenticated;
