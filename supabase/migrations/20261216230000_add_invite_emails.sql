-- One row per attempted invitation email, for the per-user daily limit. Keyed by user,
-- and kept when the share goes away, so deleting a todo doesn't free up quota.
create table public.invite_email_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  share_id uuid unique references public.todo_shares (id) on delete set null,
  created_at timestamptz not null default now()
);

create index invite_email_attempts_user_idx on public.invite_email_attempts (user_id, created_at);

revoke all on public.invite_email_attempts from anon, authenticated;
alter table public.invite_email_attempts enable row level security;

-- Decides whether the caller may email the invitation for this share and, if so,
-- counts the attempt and returns the only address it may go to.
create function public.claim_invite_email(p_share_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  address text;
begin
  if auth.uid() is null then return jsonb_build_object('status', 'refused'); end if;
  -- One claim at a time per user, so concurrent requests can't both pass the count.
  perform pg_advisory_xact_lock(hashtextextended('invite-email:' || auth.uid()::text, 0));

  select s.invited_email into address
  from public.todo_shares s join public.todos t on t.id = s.todo_id
  where s.id = p_share_id and t.owner_id = auth.uid() and s.mode = 'invite'
    and s.revoked_at is null and s.recipient_id is null and s.declined_at is null;
  if address is null
    or exists (select 1 from public.invite_email_attempts where share_id = p_share_id)
  then return jsonb_build_object('status', 'refused'); end if;

  if (select count(*) from public.invite_email_attempts
      where user_id = auth.uid() and created_at > now() - interval '24 hours') >= 20
  then return jsonb_build_object('status', 'limited'); end if;

  insert into public.invite_email_attempts (user_id, share_id) values (auth.uid(), p_share_id);
  return jsonb_build_object('status', 'send', 'email', address, 'sender',
    coalesce((select display_name from public.profiles where id = auth.uid()), 'Someone'));
end;
$$;

revoke all on function public.claim_invite_email(uuid) from public, anon;
grant execute on function public.claim_invite_email(uuid) to authenticated;
