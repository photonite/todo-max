alter table public.todo_shares add column declined_at timestamptz;

-- Per-person rejections of link shares. Only reached through security definer functions.
create table private.share_declines (
  share_id uuid not null references public.todo_shares (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (share_id, user_id)
);

alter table private.share_declines enable row level security;
revoke all on private.share_declines from public, anon, authenticated;

create or replace function public.get_share_preview(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s public.todo_shares;
  t public.todos;
  sender text;
  email text;
begin
  select * into s from public.todo_shares
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') and revoked_at is null;
  if not found then return jsonb_build_object('state', 'unavailable'); end if;

  select * into t from public.todos where id = s.todo_id;
  if t.owner_id = auth.uid() then
    return jsonb_build_object('state', 'owner', 'title', t.title);
  end if;
  if s.recipient_id is not null then
    if s.recipient_id = auth.uid() then
      return jsonb_build_object('state', 'accepted_by_you', 'title', t.title);
    end if;
    return jsonb_build_object('state', 'unavailable');
  end if;

  if s.mode = 'invite' then
    if auth.uid() is null then return jsonb_build_object('state', 'invite_signed_out'); end if;
    select u.email into email from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null;
    if email is null or private.canonical_email(email) <> private.canonical_email(s.invited_email) then
      return jsonb_build_object('state', 'invite_wrong_account', 'masked_email',
        left(s.invited_email, 1) || '***@' || split_part(s.invited_email, '@', 2));
    end if;
  end if;

  if (s.mode = 'invite' and s.declined_at is not null)
    or exists (select 1 from private.share_declines where share_id = s.id and user_id = auth.uid()) then
    return jsonb_build_object('state', 'declined');
  end if;

  select display_name into sender from public.profiles where id = t.owner_id;
  if auth.uid() is null then
    return jsonb_build_object('state', 'available', 'title', t.title, 'sender', coalesce(sender, 'Someone'));
  end if;
  return jsonb_build_object('state', 'available', 'title', t.title, 'sender', coalesce(sender, 'Someone'),
    'description', t.description, 'due_date', t.due_date);
end;
$$;

create or replace function public.accept_share(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  s public.todo_shares;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;

  select * into s from public.todo_shares
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') and revoked_at is null
    for update;
  if not found or s.recipient_id is not null or s.declined_at is not null then return false; end if;
  if exists (select 1 from private.share_declines where share_id = s.id and user_id = auth.uid()) then return false; end if;
  if exists (select 1 from public.todos where id = s.todo_id and owner_id = auth.uid()) then return false; end if;
  if s.mode = 'invite' and not exists (
    select 1 from auth.users
    where id = auth.uid() and email_confirmed_at is not null and private.canonical_email(email) = private.canonical_email(s.invited_email)
  ) then return false; end if;

  update public.todo_shares set recipient_id = auth.uid(), accepted_at = now() where id = s.id;
  update public.todos set status = 'accepted' where id = s.todo_id and status = 'open';
  return true;
end;
$$;


create function public.reject_share(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  s public.todo_shares;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;

  select * into s from public.todo_shares
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') and revoked_at is null
    for update;
  if not found or s.recipient_id is not null then return false; end if;
  if exists (select 1 from public.todos where id = s.todo_id and owner_id = auth.uid()) then return false; end if;

  if s.mode = 'invite' then
    if not exists (
      select 1 from auth.users
      where id = auth.uid() and email_confirmed_at is not null
        and private.canonical_email(email) = private.canonical_email(s.invited_email)
    ) then return false; end if;
    update public.todo_shares set declined_at = coalesce(declined_at, now()) where id = s.id;
  else
    insert into private.share_declines (share_id, user_id) values (s.id, auth.uid()) on conflict do nothing;
  end if;
  return true;
end;
$$;

revoke all on function public.reject_share(text) from public, anon, authenticated;
grant execute on function public.reject_share(text) to authenticated;
