create function public.create_personal_card(
  p_title text, p_description text, p_due_date date,
  p_color text, p_paper text, p_kind text,
  p_frame text, p_size text, p_board_id uuid
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  tid uuid;
begin
  insert into public.todos (owner_id, title, description, due_date, color, paper, kind)
  values (auth.uid(), p_title, p_description, p_due_date, p_color, p_paper, p_kind)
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

revoke all on function public.create_personal_card(text, text, date, text, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.create_personal_card(text, text, date, text, text, text, text, text, uuid) to authenticated;
