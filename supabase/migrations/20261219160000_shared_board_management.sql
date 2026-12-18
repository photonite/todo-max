create function public.update_shared_board(
  p_board_id uuid, p_name text default null, p_color text default null,
  p_surface text default null, p_tint text default null
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id and is_shared for no key update;
  if not found or coalesce(private.board_role(p_board_id), '') not in ('owner', 'admin') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.boards set
    name = coalesce(btrim(p_name, E' \t\n\r'), name),
    color = coalesce(p_color, color),
    surface = coalesce(p_surface, surface),
    surface_tint = coalesce(p_tint, surface_tint)
  where id = p_board_id;
end;
$$;

create function public.delete_shared_board(p_board_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.boards where id = p_board_id and is_shared for update;
  if not found or coalesce(private.board_role(p_board_id), '') not in ('owner', 'admin') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.boards where id = p_board_id;
end;
$$;

revoke all on function public.update_shared_board(uuid, text, text, text, text), public.delete_shared_board(uuid)
  from public, anon, authenticated;
grant execute on function public.update_shared_board(uuid, text, text, text, text), public.delete_shared_board(uuid)
  to authenticated;

create function private.signal_board_settings() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_shared and (old.name, old.color, old.surface, old.surface_tint, old.share_order, old.share_styling)
    is distinct from (new.name, new.color, new.surface, new.surface_tint, new.share_order, new.share_styling) then
    perform private.signal_board_users(new.id);
  end if;
  return null;
end;
$$;
create trigger boards_signal_settings after update on public.boards
  for each row execute function private.signal_board_settings();
revoke all on function private.signal_board_settings() from public, anon, authenticated;
