-- What dropping a note across the pinned line does for a person: nothing (block), or pin and unpin it (pin).
alter table public.board_preferences alter column sort set default 'newest';
alter table public.board_preferences
  add column drop_pins text not null default 'block' check (drop_pins in ('block', 'pin'));
