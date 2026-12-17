-- Two more papers. Only the list of allowed values changes; no row is rewritten.
alter table public.todos drop constraint todos_paper_check;
alter table public.todos add constraint todos_paper_check
  check (paper in ('plain', 'lined', 'grid', 'dotted', 'legal', 'kraft', 'crumpled', 'striped', 'checks'));
