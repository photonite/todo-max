-- Use the same parent lock as acceptance before checking invitation state.
create or replace function public.reject_share(p_token text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  hash text := encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  tid uuid;
  i public.todo_invites;
  l public.todo_links;
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select todo_id into tid from public.todo_invites where token_hash = hash;
  if tid is null then
    select todo_id into tid from public.todo_links where token_hash = hash;
    if tid is null then return false; end if;
  end if;
  perform 1 from public.todos where id = tid for no key update;
  select * into i from public.todo_invites where token_hash = hash and revoked_at is null for update;
  if found then
    if i.accepted_at is not null or private.owns_todo(i.todo_id) or not exists (
      select 1 from auth.users where id = auth.uid() and email_confirmed_at is not null
        and private.canonical_email(email) = private.canonical_email(i.invited_email)
    ) then return false; end if;
    if i.declined_at is null then
      update public.todo_invites set declined_at = now() where id = i.id;
      perform private.log_activity(i.todo_id, 'declined', p_invite_id => i.id, p_anonymous => true);
    end if;
    return true;
  end if;
  select * into l from public.todo_links where token_hash = hash and revoked_at is null;
  if not found or private.owns_todo(l.todo_id) or private.is_direct_recipient(l.todo_id) then return false; end if;
  insert into private.link_declines (link_id, user_id) values (l.id, auth.uid()) on conflict do nothing;
  return true;
end;
$$;
