create function public.get_activity_invitees(p_todo_id uuid)
returns table (invite_id uuid, display_name text, avatar_url text)
language sql stable security definer set search_path = '' as $$
  select i.id, p.display_name, p.avatar_url
  from public.todo_invites i
  join lateral (
    select min(profile.display_name) as display_name, min(profile.avatar_url) as avatar_url
    from auth.users u join public.profiles profile on profile.id = u.id
    where u.email_confirmed_at is not null
      and private.canonical_email(u.email) = private.canonical_email(i.invited_email)
    having count(*) = 1
  ) p on true
  where i.todo_id = p_todo_id and private.owns_todo(p_todo_id);
$$;

revoke all on function public.get_activity_invitees(uuid) from public, anon;
grant execute on function public.get_activity_invitees(uuid) to authenticated;
