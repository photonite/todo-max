create function private.board_role(p_board_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when exists (select 1 from public.boards where id = p_board_id and user_id = auth.uid()) then 'owner'
    else (select role from public.board_members
          where board_id = p_board_id and user_id = auth.uid() and ended_at is null)
  end;
$$;

grant select on public.board_members to authenticated;
grant select (id, board_id, invited_email, accepted_at, declined_at, revoked_at, created_at)
  on public.board_invites to authenticated;
grant select (id, board_id, revoked_at, created_at) on public.board_links to authenticated;

create policy "board participants read membership" on public.board_members
  for select to authenticated
  using (ended_at is null and private.board_role(board_id) is not null);
create policy "board managers read invites" on public.board_invites
  for select to authenticated using (private.board_role(board_id) in ('owner', 'admin'));
create policy "board managers read links" on public.board_links
  for select to authenticated using (private.board_role(board_id) in ('owner', 'admin'));

create function public.get_shared_boards()
returns table (
  id uuid, owner_id uuid, name text, color text, surface text, surface_tint text,
  share_order boolean, share_styling boolean
)
language sql stable security definer set search_path = '' as $$
  select b.id, b.user_id, b.name, b.color, b.surface, b.surface_tint, b.share_order, b.share_styling
  from public.boards b
  join public.board_members m on m.board_id = b.id
  where m.user_id = auth.uid() and m.ended_at is null;
$$;
revoke all on function public.get_shared_boards() from public, anon, authenticated;
grant execute on function public.get_shared_boards() to authenticated;

create function public.share_board(p_board_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  was_shared boolean;
begin
  select is_shared into was_shared from public.boards
  where id = p_board_id and user_id = auth.uid() for update;
  if not found then raise exception 'not allowed' using errcode = '42501'; end if;
  if not was_shared then
    insert into public.board_cards (board_id, todo_id)
    select p_board_id, todo_id from public.todo_boards
    where board_id = p_board_id and user_id = auth.uid();
    update public.boards set is_shared = true where id = p_board_id;
  end if;
end;
$$;
revoke all on function public.share_board(uuid) from public, anon, authenticated;
grant execute on function public.share_board(uuid) to authenticated;

drop policy "users place accessible todos" on public.todo_boards;
create policy "users place accessible todos" on public.todo_boards
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.todos t where t.id = todo_id)
    and exists (select 1 from public.boards b where b.id = board_id and b.user_id = (select auth.uid()))
  );
drop policy "users move their todos" on public.todo_boards;
create policy "users move their todos" on public.todo_boards
  for update to authenticated using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.boards b where b.id = board_id and b.user_id = (select auth.uid()))
  );

create function public.invite_to_board(p_board_id uuid, p_email text, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  new_id uuid;
begin
  perform 1 from public.boards where id = p_board_id for no key update;
  if private.board_role(p_board_id) not in ('owner', 'admin') or private.board_role(p_board_id) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not exists (select 1 from public.boards where id = p_board_id and is_shared) then
    raise exception 'board is private' using errcode = '23514';
  end if;
  if p_email is null or p_email !~ '^[^[:space:]@]+@[^[:space:]@.]+(\.[^[:space:]@.]+)+$' then
    raise exception 'invalid email' using errcode = '23514';
  end if;
  if exists (
    select 1 from auth.users u
    where u.email_confirmed_at is not null
      and private.canonical_email(u.email) = private.canonical_email(p_email)
      and (exists (select 1 from public.boards b where b.id = p_board_id and b.user_id = u.id)
        or exists (select 1 from public.board_members m where m.board_id = p_board_id and m.user_id = u.id and m.ended_at is null))
  ) then return jsonb_build_object('status', 'member'); end if;
  if exists (
    select 1 from public.board_invites
    where board_id = p_board_id and accepted_at is null and declined_at is null and revoked_at is null
      and private.canonical_email(invited_email) = private.canonical_email(p_email)
  ) then return jsonb_build_object('status', 'exists'); end if;
  insert into public.board_invites (board_id, invited_email, token_hash)
  values (p_board_id, p_email, p_token_hash) returning id into new_id;
  return jsonb_build_object('status', 'created', 'id', new_id);
end;
$$;

create function public.withdraw_board_invite(p_invite_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  bid uuid;
begin
  select board_id into bid from public.board_invites where id = p_invite_id;
  perform 1 from public.boards where id = bid for no key update;
  if private.board_role(bid) not in ('owner', 'admin') or private.board_role(bid) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.board_invites set revoked_at = now()
  where id = p_invite_id and accepted_at is null and revoked_at is null;
end;
$$;

create function public.replace_board_link(p_board_id uuid, p_token_hash text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id for no key update;
  if private.board_role(p_board_id) not in ('owner', 'admin') or private.board_role(p_board_id) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not exists (select 1 from public.boards where id = p_board_id and is_shared) then
    raise exception 'board is private' using errcode = '23514';
  end if;
  update public.board_links set revoked_at = now() where board_id = p_board_id and revoked_at is null;
  insert into public.board_links (board_id, token_hash) values (p_board_id, p_token_hash);
end;
$$;

create function public.turn_off_board_link(p_board_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id for no key update;
  if private.board_role(p_board_id) not in ('owner', 'admin') or private.board_role(p_board_id) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.board_links set revoked_at = now() where board_id = p_board_id and revoked_at is null;
end;
$$;

create function public.get_board_share_preview(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  hash text := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  invitation public.board_invites;
  link public.board_links;
  bid uuid;
begin
  select * into invitation from public.board_invites where token_hash = hash and revoked_at is null;
  if found then
    bid := invitation.board_id;
  else
    select * into link from public.board_links where token_hash = hash and revoked_at is null;
    if not found then return jsonb_build_object('state', 'unavailable'); end if;
    bid := link.board_id;
  end if;
  if auth.uid() is null then return jsonb_build_object('state', 'signed_out'); end if;
  if private.board_role(bid) is not null then
    return jsonb_build_object('state', 'member', 'board_id', bid);
  end if;
  if invitation.id is not null then
    if invitation.accepted_at is not null or invitation.declined_at is not null then
      return jsonb_build_object('state', 'unavailable');
    end if;
    if not exists (
      select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null
        and private.canonical_email(email) = private.canonical_email(invitation.invited_email)
    ) then return jsonb_build_object('state', 'wrong_account'); end if;
  elsif exists (
    select 1 from public.board_members where board_id = bid and user_id = auth.uid() and end_reason = 'removed'
  ) then return jsonb_build_object('state', 'unavailable');
  end if;
  return jsonb_build_object('state', 'available');
end;
$$;
revoke all on function public.get_board_share_preview(text) from public, anon, authenticated;
grant execute on function public.get_board_share_preview(text) to anon, authenticated;

create function public.accept_board_share(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  hash text := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  bid uuid;
  invitation public.board_invites;
  link public.board_links;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select board_id into bid from public.board_invites where token_hash = hash;
  if bid is null then
    select board_id into bid from public.board_links where token_hash = hash;
    if bid is null then return false; end if;
  end if;
  perform 1 from public.boards where id = bid for no key update;
  if private.board_role(bid) = 'owner' then return false; end if;
  select * into invitation from public.board_invites where token_hash = hash and revoked_at is null;
  if found then
    if invitation.accepted_at is not null then
      return invitation.accepted_by = auth.uid() and private.board_role(bid) is not null;
    end if;
    if invitation.declined_at is not null or not exists (
      select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null
        and private.canonical_email(email) = private.canonical_email(invitation.invited_email)
    ) then return false; end if;
    update public.board_invites set accepted_by = auth.uid(), accepted_at = now() where id = invitation.id;
  else
    select * into link from public.board_links where token_hash = hash and revoked_at is null;
    if not found or exists (
      select 1 from public.board_members where board_id = bid and user_id = auth.uid() and end_reason = 'removed'
    ) then return false; end if;
  end if;
  if private.board_role(bid) is not null then return true; end if;
  insert into public.board_members (board_id, user_id) values (bid, auth.uid())
  on conflict (board_id, user_id) do update
    set role = 'member', joined_at = now(), ended_at = null, end_reason = null;
  return true;
end;
$$;

create function public.remove_board_member(p_board_id uuid, p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id for no key update;
  if private.board_role(p_board_id) not in ('owner', 'admin') or private.board_role(p_board_id) is null
    or p_user_id = (select user_id from public.boards where id = p_board_id)
    or p_user_id = auth.uid() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.board_members set ended_at = now(), end_reason = 'removed'
  where board_id = p_board_id and user_id = p_user_id and (ended_at is null or end_reason = 'left');
  update public.board_invites i set revoked_at = now()
  from auth.users u
  where u.id = p_user_id and i.board_id = p_board_id and i.accepted_at is null and i.revoked_at is null
    and private.canonical_email(i.invited_email) = private.canonical_email(u.email);
end;
$$;

create function public.leave_board(p_board_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id for no key update;
  if private.board_role(p_board_id) not in ('member', 'admin') or private.board_role(p_board_id) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.board_members set ended_at = now(), end_reason = 'left'
  where board_id = p_board_id and user_id = auth.uid() and ended_at is null;
end;
$$;

create function public.set_board_member_role(p_board_id uuid, p_user_id uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id for no key update;
  if private.board_role(p_board_id) not in ('owner', 'admin') or private.board_role(p_board_id) is null
    or p_user_id = (select user_id from public.boards where id = p_board_id)
    or p_user_id = auth.uid() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('member', 'admin') then
    raise exception 'invalid role' using errcode = '23514';
  end if;
  update public.board_members set role = p_role
  where board_id = p_board_id and user_id = p_user_id and ended_at is null;
  if not found then raise exception 'member not found' using errcode = 'P0002'; end if;
end;
$$;

alter table public.invite_email_attempts
  add column board_invite_id uuid unique references public.board_invites (id) on delete set null;

create function public.claim_board_invite_email(p_invite_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  invitation public.board_invites;
begin
  if auth.uid() is null then return jsonb_build_object('status', 'refused'); end if;
  perform pg_advisory_xact_lock(hashtextextended('invite-email:' || auth.uid()::text, 0));
  select * into invitation from public.board_invites where id = p_invite_id
    and revoked_at is null and accepted_at is null and declined_at is null;
  if invitation.id is null
    or coalesce(private.board_role(invitation.board_id), '') not in ('owner', 'admin')
    or exists (select 1 from public.invite_email_attempts where board_invite_id = p_invite_id)
  then return jsonb_build_object('status', 'refused'); end if;
  if (select count(*) from public.invite_email_attempts
      where user_id = auth.uid() and created_at > now() - interval '24 hours') >= 20
  then return jsonb_build_object('status', 'limited'); end if;
  insert into public.invite_email_attempts (user_id, board_invite_id) values (auth.uid(), p_invite_id);
  return jsonb_build_object('status', 'send', 'email', invitation.invited_email, 'sender',
    coalesce((select display_name from public.profiles where id = auth.uid()), 'Someone'));
end;
$$;

revoke all on function public.invite_to_board(uuid, text, text), public.withdraw_board_invite(uuid),
  public.replace_board_link(uuid, text), public.turn_off_board_link(uuid), public.accept_board_share(text),
  public.remove_board_member(uuid, uuid), public.leave_board(uuid), public.set_board_member_role(uuid, uuid, text),
  public.claim_board_invite_email(uuid)
  from public, anon, authenticated;
grant execute on function public.invite_to_board(uuid, text, text), public.withdraw_board_invite(uuid),
  public.replace_board_link(uuid, text), public.turn_off_board_link(uuid), public.accept_board_share(text),
  public.remove_board_member(uuid, uuid), public.leave_board(uuid), public.set_board_member_role(uuid, uuid, text),
  public.claim_board_invite_email(uuid)
  to authenticated;
