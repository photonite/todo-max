-- Someone who may join a board is told which board it is and whose it is, so they know what they are accepting.
-- Nothing is shown before they are signed in as a person the invitation or link lets in: every other state still carries no details.
-- An invitation does not record who sent it, so the board's owner is named.
create or replace function public.get_board_share_preview(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  hash text := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  invitation public.board_invites;
  link public.board_links;
  bid uuid;
  shared record;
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
  select b.name, b.color, p.display_name, p.avatar_url into shared
    from public.boards b join public.profiles p on p.id = b.user_id
    where b.id = bid;
  return jsonb_build_object(
    'state', 'available',
    'board_name', shared.name,
    'board_color', shared.color,
    'owner_name', shared.display_name,
    'owner_avatar', shared.avatar_url
  );
end;
$$;
