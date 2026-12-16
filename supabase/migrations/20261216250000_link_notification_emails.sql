-- Notification emails link to their todo, so claiming returns the todo's id.
-- A function's return type can't be changed in place: drop and recreate it, same body and grants.
drop function public.claim_due_emails(integer);

create function public.claim_due_emails(p_limit integer default 20)
returns table (id bigint, kind text, actor_name text, todo_id uuid, todo_title text, email text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  due bigint[];
begin
  select array_agg(d.id) into due from (
    select n.id from public.notifications n
    where n.email_due_at <= now()
      and n.email_sent_at is null and n.email_dropped_at is null and n.email_attempts < 5
    order by n.id
    limit p_limit
    for update skip locked
  ) d;
  if due is null then return; end if;

  -- Drop whatever stopped being true while it waited.
  update public.notifications n set email_dropped_at = now()
  where n.id = any (due) and (
    n.read_at is not null
    or n.todo_id is null
    -- Only a later status event replaces a status email. Joins, leaves and starts don't.
    or (n.kind in ('done_by_recipient', 'reopened_by_owner') and exists (
      select 1 from public.notifications newer
      where newer.todo_id = n.todo_id and newer.user_id = n.user_id and newer.id > n.id
        and newer.kind in ('done_by_recipient', 'done_by_owner', 'reopened_by_recipient', 'reopened_by_owner')
    ))
    or not exists (
      select 1 from public.todos t
      where t.id = n.todo_id
        and (t.owner_id = n.user_id or exists (
          select 1 from public.todo_members m where m.todo_id = t.id and m.user_id = n.user_id and m.ended_at is null))
        and not (n.kind = 'done_by_recipient' and t.status <> 'done')
        and not (n.kind = 'reopened_by_owner' and t.status = 'done')
    )
    or not exists (
      select 1 from auth.users u
      where u.id = n.user_id and u.email is not null and u.email_confirmed_at is not null
    )
  );

  return query
    update public.notifications n
    set email_attempts = n.email_attempts + 1, email_due_at = now() + interval '5 minutes'
    from auth.users u
    where n.id = any (due) and n.email_dropped_at is null and u.id = n.user_id
    returning n.id, n.kind, n.actor_name, n.todo_id, n.todo_title, u.email::text;
end;
$$;

revoke all on function public.claim_due_emails(integer) from public, anon, authenticated;
grant execute on function public.claim_due_emails(integer) to service_role;
