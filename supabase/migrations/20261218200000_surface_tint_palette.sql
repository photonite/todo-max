-- A clearer palette for surface colors: white is added, sand becomes amber and sky becomes indigo, and teal is new.
alter table public.boards drop constraint boards_surface_tint_check;
alter table public.board_preferences drop constraint board_preferences_default_surface_tint_check;

update public.boards set surface_tint = 'amber' where surface_tint = 'sand';
update public.boards set surface_tint = 'indigo' where surface_tint = 'sky';
update public.board_preferences set default_surface_tint = 'amber' where default_surface_tint = 'sand';
update public.board_preferences set default_surface_tint = 'indigo' where default_surface_tint = 'sky';

alter table public.boards add constraint boards_surface_tint_check
  check (surface_tint in ('natural', 'white', 'amber', 'sage', 'teal', 'indigo', 'rose', 'slate'));
alter table public.board_preferences add constraint board_preferences_default_surface_tint_check
  check (default_surface_tint in ('natural', 'white', 'amber', 'sage', 'teal', 'indigo', 'rose', 'slate'));
