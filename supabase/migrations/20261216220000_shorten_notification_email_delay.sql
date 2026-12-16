-- Two minutes felt too long; 30 seconds still covers undoing a mistaken "done".
create or replace function private.notify(
  p_user uuid, p_kind text, p_todo_id uuid, p_share_id uuid, p_title text, p_email boolean
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- No actor means a system operation (such as an account deletion cascade).
  if auth.uid() is null or p_user is null or p_user = auth.uid() then return; end if;
  insert into public.notifications (user_id, kind, todo_id, share_id, actor_name, todo_title, email_due_at)
  values (
    p_user, p_kind, p_todo_id, p_share_id,
    coalesce((select display_name from public.profiles where id = auth.uid()), 'Someone'),
    p_title,
    case when p_email then now() + interval '30 seconds' end
  );
end;
$$;
