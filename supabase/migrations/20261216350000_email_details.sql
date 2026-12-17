-- What a notification email shows about its todo. Read when the email is claimed, after the
-- check that its addressee is still on the todo, so nothing is copied or stale.
create function private.email_details(p_id bigint) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'color', t.color,
    'status', t.status,
    'description', left(t.description, 401),
    'due_date', t.due_date,
    -- Someone invited to a subtask alone can't see what it is a part of.
    'parent', (
      select jsonb_build_object('id', p.id, 'title', p.title) from public.todos p
      where p.id = t.parent_id and n.user_id in (select private.people_on(p.id))
    ),
    'subtasks', coalesce((
      select jsonb_agg(jsonb_build_object('title', s.title, 'done', s.status = 'done') order by s.created_at, s.id)
      from (select * from public.todos where parent_id = t.id order by created_at, id limit 5) s
    ), '[]'::jsonb),
    'subtask_count', (select count(*) from public.todos where parent_id = t.id),
    'comments', case when n.kind = 'commented' then coalesce((
      select jsonb_agg(jsonb_build_object('author', c.author, 'body', c.body) order by c.id)
      from (
        select e.id, coalesce(pr.display_name, 'Someone') as author, left(e.body, 281) as body
        from public.todo_entries e
        left join public.profiles pr on pr.id = e.author_id
        where e.todo_id = t.id and e.id >= n.first_entry_id and e.deleted_at is null and e.body is not null
          and e.author_id is distinct from n.user_id
        order by e.id desc limit 3
      ) c
    ), '[]'::jsonb) else '[]'::jsonb end
  )
  from public.notifications n join public.todos t on t.id = n.todo_id
  where n.id = p_id
$$;
revoke all on function private.email_details(bigint) from public, anon, authenticated;

drop function public.claim_due_emails(integer);
create function public.claim_due_emails(p_limit integer default 20)
returns table (id bigint, kind text, actor_name text, todo_id uuid, todo_title text, email text, comment_count integer, actor_names text[], details jsonb)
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
    or (n.kind in ('done_by_recipient', 'done_by_owner', 'reopened_by_owner') and exists (
      select 1 from public.notifications newer
      where newer.todo_id = n.todo_id and newer.user_id = n.user_id and newer.id > n.id
        and newer.kind in ('done_by_recipient', 'done_by_owner', 'reopened_by_recipient', 'reopened_by_owner')
    ))
    or not exists (
      select 1 from public.todos t
      where t.id = n.todo_id
        and n.user_id in (select private.people_on(t.id))
        and not (n.kind in ('done_by_recipient', 'done_by_owner') and t.status <> 'done')
        and not (n.kind = 'reopened_by_owner' and t.status = 'done')
        and not (n.kind = 'assigned' and not exists (
          select 1 from public.todo_assignees a where a.todo_id = t.id and a.user_id = n.user_id))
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
    returning n.id, n.kind, n.actor_name, n.todo_id, n.todo_title, u.email::text, n.comment_count, n.actor_names, private.email_details(n.id);
end;
$$;
revoke all on function public.claim_due_emails(integer) from public, anon, authenticated;
grant execute on function public.claim_due_emails(integer) to service_role;

create or replace function public.claim_invite_email(p_invite_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  address text;
begin
  if auth.uid() is null then return jsonb_build_object('status', 'refused'); end if;
  perform pg_advisory_xact_lock(hashtextextended('invite-email:' || auth.uid()::text, 0));

  select i.invited_email into address
  from public.todo_invites i
  where i.id = p_invite_id and private.manages_todo(i.todo_id)
    and i.revoked_at is null and i.accepted_at is null and i.declined_at is null;
  if address is null
    or exists (select 1 from public.invite_email_attempts where invite_id = p_invite_id)
  then return jsonb_build_object('status', 'refused'); end if;

  if (select count(*) from public.invite_email_attempts
      where user_id = auth.uid() and created_at > now() - interval '24 hours') >= 20
  then return jsonb_build_object('status', 'limited'); end if;

  insert into public.invite_email_attempts (user_id, invite_id) values (auth.uid(), p_invite_id);
  return jsonb_build_object('status', 'send', 'email', address, 'sender',
    coalesce((select display_name from public.profiles where id = auth.uid()), 'Someone'),
    'title', (select t.title from public.todo_invites i join public.todos t on t.id = i.todo_id where i.id = p_invite_id),
    'assigned', (
      select t.title from public.todo_invite_assignees a join public.todos t on t.id = a.todo_id
      where a.invite_id = p_invite_id order by t.created_at, t.id limit 1
    ));
end;
$$;

-- Which introduction an invitation email gets. Server only: a signed-in user who could call
-- this could find out whether any address has an account.
create function public.invite_has_account(p_invite_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.todo_invites i
    join auth.users u on private.canonical_email(u.email) = private.canonical_email(i.invited_email)
    where i.id = p_invite_id and u.email_confirmed_at is not null
  )
$$;
revoke all on function public.invite_has_account(uuid) from public, anon, authenticated;
grant execute on function public.invite_has_account(uuid) to service_role;
