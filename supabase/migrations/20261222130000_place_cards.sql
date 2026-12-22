-- A card made on Focus is placed there, and one made on a board is placed on it; a card with no placement is in Unsorted.
create or replace function public.create_personal_card(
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
  if p_board_id is null then
    insert into public.todo_focus (user_id, todo_id) values (auth.uid(), tid);
  else
    insert into public.todo_boards (user_id, todo_id, board_id) values (auth.uid(), tid, p_board_id);
  end if;
  return tid;
end;
$$;

-- Take a todo off one of the person's boards, put it on another, or both. A place is 'focus', a board id, or null for none.
create function public.place_todo(p_todo_id uuid, p_from text, p_to text) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if p_from = 'focus' then
    delete from public.todo_focus where user_id = auth.uid() and todo_id = p_todo_id;
  elsif p_from is not null then
    delete from public.todo_boards where user_id = auth.uid() and todo_id = p_todo_id and board_id = p_from::uuid;
  end if;
  if p_to = 'focus' then
    insert into public.todo_focus (user_id, todo_id) values (auth.uid(), p_todo_id) on conflict do nothing;
  elsif p_to is not null then
    insert into public.todo_boards (user_id, todo_id, board_id) values (auth.uid(), p_todo_id, p_to::uuid) on conflict do nothing;
  end if;
end;
$$;
revoke all on function public.place_todo(uuid, text, text) from public, anon, authenticated;
grant execute on function public.place_todo(uuid, text, text) to authenticated;

-- Deleting a personal board keeps its todos: those on no other board of the person go to Focus, not to Unsorted.
create function public.delete_board(p_board_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id and user_id = auth.uid() and not is_shared for update;
  if not found then raise exception 'not allowed' using errcode = '42501'; end if;
  insert into public.todo_focus (user_id, todo_id)
  select tb.user_id, tb.todo_id from public.todo_boards tb
  where tb.user_id = auth.uid() and tb.board_id = p_board_id
    and not exists (select 1 from public.todo_boards o where o.user_id = tb.user_id and o.todo_id = tb.todo_id and o.board_id <> p_board_id)
  on conflict do nothing;
  delete from public.boards where id = p_board_id and user_id = auth.uid();
end;
$$;
revoke all on function public.delete_board(uuid) from public, anon, authenticated;
grant execute on function public.delete_board(uuid) to authenticated;
