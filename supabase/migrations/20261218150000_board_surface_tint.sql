-- The color of a board's surface, chosen apart from its pattern. Natural is each pattern's own color, so nothing changes
-- for anyone until they pick one. The default board's is kept on board_preferences, where null means natural.
alter table public.boards
  add column surface_tint text not null default 'natural'
  check (surface_tint in ('natural', 'sand', 'sage', 'sky', 'rose', 'slate'));

alter table public.board_preferences
  add column default_surface_tint text
  check (default_surface_tint in ('natural', 'sand', 'sage', 'sky', 'rose', 'slate'));

revoke update on public.boards from authenticated;
grant update (name, color, sort, position, surface, surface_tint) on public.boards to authenticated;
