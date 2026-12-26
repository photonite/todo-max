-- An import is made in one call, so in one transaction: all of it or none of it, even if the request is stopped part-way.
-- Both functions run as the person and make cards only through the functions the app already writes with, so every rule
-- that applies to a card made by hand applies here too. The file is checked by the server before it gets here.

-- One card, then what is inside it, then its status: last, so a todo is never finished before the todos inside it.
-- A top-level card has no parent and goes to `p_place`: {"kind": "unsorted" | "focus"}, or {"kind": "board", "board": id, "shared": bool}.
create function public.import_card(p_card jsonb, p_place jsonb, p_parent uuid) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  tid uuid;
  item jsonb;
  due date := nullif(p_card->>'due_date', '')::date;
begin
  if p_parent is not null then
    tid := public.add_subtask(p_parent, p_card->>'title', p_card->>'kind');
    if p_card->>'description' is not null or due is not null then
      update public.todos set description = p_card->>'description', due_date = due where id = tid;
      if not found then
        raise exception 'card not found' using errcode = '42501';
      end if;
    end if;
  elsif p_place->>'kind' = 'board' and (p_place->>'shared')::boolean then
    tid := public.create_board_card(
      (p_place->>'board')::uuid, p_card->>'title', p_card->>'description', due, p_card->>'color', p_card->>'paper',
      p_card->>'kind', p_card->>'frame', p_card->>'size'
    );
  else
    tid := public.create_personal_card(
      p_card->>'title', p_card->>'description', due, p_card->>'color', p_card->>'paper', p_card->>'kind',
      p_card->>'frame', p_card->>'size', case when p_place->>'kind' = 'board' then (p_place->>'board')::uuid end
    );
    -- A card made with no board is put on Focus; Unsorted is being on no board at all.
    if p_place->>'kind' = 'unsorted' then
      perform public.place_todo(tid, 'focus', null);
    end if;
  end if;

  for item in select value from jsonb_array_elements(coalesce(p_card->'attachments', '[]'::jsonb)) loop
    perform public.add_attachment(tid, item->>'name', item->>'url');
  end loop;
  for item in select value from jsonb_array_elements(coalesce(p_card->'cards', '[]'::jsonb)) loop
    perform public.import_card(item, p_place, tid);
  end loop;
  if p_card->>'status' in ('in_progress', 'done') then
    perform public.set_todo_status(tid, p_card->>'status');
  end if;
end;
$$;

-- The whole import: {"groups": [{"board": {name, color, surface, tint, sort, position} | null, "place": …, "cards": [...]}]}.
-- A group with a board makes that board, as the person, and puts its cards on it; one without puts its cards in its place.
-- Returns the last board made, for a board file to go to.
create function public.import_plan(p_plan jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  grp jsonb;
  card jsonb;
  place jsonb;
  made uuid;
begin
  if jsonb_typeof(p_plan->'groups') is distinct from 'array' then
    raise exception 'not an import plan' using errcode = '22023';
  end if;
  for grp in select value from jsonb_array_elements(p_plan->'groups') loop
    if jsonb_typeof(grp->'board') = 'object' then
      insert into public.boards (user_id, name, color, surface, surface_tint, sort, position)
      values (
        auth.uid(), grp->'board'->>'name', grp->'board'->>'color', grp->'board'->>'surface', grp->'board'->>'tint',
        grp->'board'->>'sort', (grp->'board'->>'position')::double precision
      )
      returning id into made;
      place := jsonb_build_object('kind', 'board', 'board', made, 'shared', false);
    else
      place := grp->'place';
    end if;
    for card in select value from jsonb_array_elements(coalesce(grp->'cards', '[]'::jsonb)) loop
      perform public.import_card(card, place, null);
    end loop;
  end loop;
  return made;
end;
$$;

revoke all on function public.import_card(jsonb, jsonb, uuid) from public, anon;
revoke all on function public.import_plan(jsonb) from public, anon;
grant execute on function public.import_card(jsonb, jsonb, uuid) to authenticated;
grant execute on function public.import_plan(jsonb) to authenticated;
