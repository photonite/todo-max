-- The backdrop behind a board's notes. Dots is what every board looked like before there was a choice, so it is the default,
-- and nothing has to be written for anyone. The default board's is kept on board_preferences like its name and color, where
-- null means dots.
alter table public.boards
  add column surface text not null default 'dots'
  check (surface in ('dots', 'cork', 'chalkboard', 'grid', 'linen', 'plain'));

alter table public.board_preferences
  add column default_surface text
  check (default_surface in ('dots', 'cork', 'chalkboard', 'grid', 'linen', 'plain'));

-- A board is changed by its person through name, color, sort, position and now surface; nothing else.
revoke update on public.boards from authenticated;
grant update (name, color, sort, position, surface) on public.boards to authenticated;
