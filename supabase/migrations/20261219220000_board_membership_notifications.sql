-- The owner of a shared board hears when someone joins it or leaves it. The board's name is kept on the notification like a todo's title.
alter table public.notifications add column board_id uuid references public.boards (id) on delete set null;

alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind in (
  'accepted', 'left', 'invite_declined', 'started', 'done_by_recipient', 'reopened_by_recipient',
  'done_by_owner', 'reopened_by_owner', 'revoked', 'deleted', 'commented',
  'subtask_added', 'assigned', 'attached', 'board_joined', 'board_left'
));

create function private.notify_board_membership() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  b public.boards;
  kind text;
begin
  if tg_op = 'INSERT' or (old.ended_at is not null and new.ended_at is null) then
    kind := 'board_joined';
  elsif old.ended_at is null and new.end_reason = 'left' then
    kind := 'board_left';
  else
    return null;
  end if;
  select * into b from public.boards where id = new.board_id;
  if not found or b.user_id = new.user_id then return null; end if;
  insert into public.notifications (user_id, kind, board_id, actor_name, todo_title)
  values (
    b.user_id, kind, b.id,
    coalesce((select display_name from public.profiles where id = new.user_id), 'Someone'),
    b.name
  );
  return null;
end;
$$;

create trigger board_members_notify
  after insert or update on public.board_members
  for each row execute function private.notify_board_membership();
