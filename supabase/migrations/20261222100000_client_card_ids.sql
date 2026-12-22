-- A new card can be given its id by the client, so the card can open at once and be saved in the background.
-- A taken id fails the insert, so one person cannot overwrite or reveal another's card.
drop function public.create_personal_card(text, text, date, text, text, text, text, text, uuid);
create function public.create_personal_card(
  p_title text, p_description text, p_due_date date,
  p_color text, p_paper text, p_kind text,
  p_frame text, p_size text, p_board_id uuid, p_id uuid default null
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  tid uuid;
begin
  insert into public.todos (id, owner_id, title, description, due_date, color, paper, kind)
  values (coalesce(p_id, gen_random_uuid()), auth.uid(), p_title, p_description, p_due_date, p_color, p_paper, p_kind)
  returning id into tid;

  if p_frame is not null then
    insert into public.todo_frames (user_id, todo_id, frame) values (auth.uid(), tid, p_frame);
  end if;
  if p_size is not null then
    insert into public.todo_sizes (user_id, todo_id, size) values (auth.uid(), tid, p_size);
  end if;
  if p_board_id is not null then
    insert into public.todo_boards (user_id, todo_id, board_id) values (auth.uid(), tid, p_board_id);
  end if;
  return tid;
end;
$$;
revoke all on function public.create_personal_card(text, text, date, text, text, text, text, text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.create_personal_card(text, text, date, text, text, text, text, text, uuid, uuid) to authenticated;

drop function public.create_board_card(uuid, text, text, date, text, text, text, text, text);
create function public.create_board_card(
  p_board_id uuid, p_title text, p_description text, p_due_date date,
  p_color text, p_paper text, p_kind text, p_frame text, p_size text default null, p_id uuid default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  tid uuid;
  together boolean;
begin
  select share_styling into together from public.boards where id = p_board_id and is_shared for no key update;
  if not found or private.board_role(p_board_id) is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.todos (id, owner_id, title, description, due_date, color, paper, kind)
  values (coalesce(p_id, gen_random_uuid()), auth.uid(), p_title, p_description, p_due_date, p_color, p_paper, p_kind)
  returning id into tid;
  if p_frame is not null then
    insert into public.todo_frames (user_id, todo_id, frame) values (auth.uid(), tid, p_frame);
  end if;
  if p_size is not null then
    insert into public.todo_sizes (user_id, todo_id, size) values (auth.uid(), tid, p_size);
  end if;
  insert into public.board_cards (board_id, todo_id, shared_frame, shared_size)
  values (p_board_id, tid, case when together then p_frame end, case when together then p_size end);
  return tid;
end;
$$;
revoke all on function public.create_board_card(uuid, text, text, date, text, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.create_board_card(uuid, text, text, date, text, text, text, text, text, uuid) to authenticated;
