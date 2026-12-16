-- A todo can be assigned to someone who has been invited by email and hasn't accepted yet.
create table public.todo_invite_assignees (
  todo_id uuid not null references public.todos (id) on delete cascade,
  invite_id uuid not null references public.todo_invites (id) on delete cascade,
  primary key (todo_id, invite_id)
);
create index todo_invite_assignees_invite_idx on public.todo_invite_assignees (invite_id);
alter table public.todo_invite_assignees enable row level security;
revoke all on public.todo_invite_assignees from anon, authenticated;
grant select on public.todo_invite_assignees to authenticated;
-- Like the invites themselves, only for the people who manage the todo.
create policy "managers read invited assignees" on public.todo_invite_assignees
  for select to authenticated using (private.manages_todo(todo_id));

create function public.set_invite_assigned(p_todo_id uuid, p_invite_id uuid, p_assigned boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  i public.todo_invites;
begin
  perform 1 from public.todos where id = p_todo_id for no key update;
  select * into i from public.todo_invites
  where id = p_invite_id and accepted_at is null and declined_at is null and revoked_at is null;
  if not found
     or not exists (select 1 from private.lineage(p_todo_id) l where l.id = i.todo_id)
     or not private.manages_todo(i.todo_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_assigned then
    insert into public.todo_invite_assignees values (p_todo_id, p_invite_id) on conflict do nothing;
  else
    delete from public.todo_invite_assignees where todo_id = p_todo_id and invite_id = p_invite_id;
  end if;
end;
$$;
revoke all on function public.set_invite_assigned(uuid, uuid, boolean) from public, anon;
grant execute on function public.set_invite_assigned(uuid, uuid, boolean) to authenticated;

-- Accepting makes it a real assignment. Declining or withdrawing drops it.
create function private.settle_invite_assignments() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.accepted_at is not null and new.accepted_by is not null then
    insert into public.todo_assignees (todo_id, user_id)
    select todo_id, new.accepted_by from public.todo_invite_assignees where invite_id = new.id
    on conflict do nothing;
  end if;
  delete from public.todo_invite_assignees where invite_id = new.id;
  return null;
end;
$$;
create trigger todo_invites_settle_assignments
  after update of accepted_at, declined_at, revoked_at on public.todo_invites
  for each row when (new.accepted_at is not null or new.declined_at is not null or new.revoked_at is not null)
  execute function private.settle_invite_assignments();
