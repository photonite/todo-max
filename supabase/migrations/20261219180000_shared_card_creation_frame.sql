-- A note made on a shared board whose members keep frames and sizes together starts with the ones it was made with.
drop function public.create_board_card(uuid, text, text, date, text, text, text, text);
create function public.create_board_card(
  p_board_id uuid, p_title text, p_description text, p_due_date date,
  p_color text, p_paper text, p_kind text, p_frame text, p_size text default null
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
  insert into public.todos (owner_id, title, description, due_date, color, paper, kind)
  values (auth.uid(), p_title, p_description, p_due_date, p_color, p_paper, p_kind)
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
revoke all on function public.create_board_card(uuid, text, text, date, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_board_card(uuid, text, text, date, text, text, text, text, text) to authenticated;
