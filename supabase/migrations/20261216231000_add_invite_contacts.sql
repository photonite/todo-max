-- Addresses a user has invited, for suggestions. Separate from todo_shares so they
-- outlive deleted todos and can be removed without touching a share.
create table public.invite_contacts (
  owner_id uuid not null references auth.users (id) on delete cascade,
  canonical text not null,
  email text not null,
  last_invited_at timestamptz not null,
  primary key (owner_id, canonical)
);

revoke all on public.invite_contacts from anon, authenticated;
grant select, delete on public.invite_contacts to authenticated;

alter table public.invite_contacts enable row level security;
create policy "users read their invite contacts" on public.invite_contacts
  for select to authenticated using (owner_id = (select auth.uid()));
create policy "users remove their invite contacts" on public.invite_contacts
  for delete to authenticated using (owner_id = (select auth.uid()));

create function private.remember_invite() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.invite_contacts (owner_id, canonical, email, last_invited_at)
  select owner_id, private.canonical_email(new.invited_email), new.invited_email, clock_timestamp()
  from public.todos where id = new.todo_id
  on conflict (owner_id, canonical)
    do update set email = excluded.email, last_invited_at = excluded.last_invited_at;
  return null;
end;
$$;

create trigger todo_shares_remember_invite
  after insert on public.todo_shares
  for each row when (new.mode = 'invite')
  execute function private.remember_invite();

create function private.backfill_invite_contacts() returns void
language sql set search_path = '' as $$
  insert into public.invite_contacts (owner_id, canonical, email, last_invited_at)
  select distinct on (t.owner_id, private.canonical_email(s.invited_email))
    t.owner_id, private.canonical_email(s.invited_email), s.invited_email, s.created_at
  from public.todo_shares s join public.todos t on t.id = s.todo_id
  where s.mode = 'invite'
  order by t.owner_id, private.canonical_email(s.invited_email), s.created_at desc
  on conflict do nothing;
$$;

revoke all on function private.remember_invite(), private.backfill_invite_contacts() from public;

select private.backfill_invite_contacts();
