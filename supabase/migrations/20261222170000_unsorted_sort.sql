-- Unsorted keeps its own way of ordering, apart from Focus's. It has no order of its own to drag cards into.
alter table public.board_preferences
  add column unsorted_sort text not null default 'newest' check (unsorted_sort in ('newest', 'oldest', 'due', 'title'));
