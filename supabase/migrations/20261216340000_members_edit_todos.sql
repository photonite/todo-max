-- Everyone on a todo can edit its title and due date, as they already could its description.
drop policy "managers update todos" on public.todos;
create policy "people on a todo update it" on public.todos
  for update to authenticated
  using (private.owns_todo(id) or private.is_recipient(id))
  with check (private.owns_todo(id) or private.is_recipient(id));

-- How the note looks stays with the people who manage it.
create function private.guard_look() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and pg_trigger_depth() = 1 and not private.manages_todo(new.id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger todos_guard_look
  before update of color, paper on public.todos
  for each row when ((new.color, new.paper) is distinct from (old.color, old.paper))
  execute function private.guard_look();
