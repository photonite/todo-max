-- One more surface: baize.
alter table public.boards drop constraint boards_surface_check;
alter table public.boards add constraint boards_surface_check
  check (surface in ('dots', 'grid', 'ruled', 'linen', 'cork', 'wood', 'bamboo', 'felt', 'glass', 'styrofoam', 'baize', 'chalkboard', 'plain'));
alter table public.board_preferences drop constraint board_preferences_default_surface_check;
alter table public.board_preferences add constraint board_preferences_default_surface_check
  check (default_surface in ('dots', 'grid', 'ruled', 'linen', 'cork', 'wood', 'bamboo', 'felt', 'glass', 'styrofoam', 'baize', 'chalkboard', 'plain'));
