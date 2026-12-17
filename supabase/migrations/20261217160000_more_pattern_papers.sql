-- Eight more papers: stars, hearts, scales, zigzag, graph, linen, leaves and clouds. Only the list of allowed values changes.
alter table public.todos drop constraint todos_paper_check;
alter table public.todos add constraint todos_paper_check
  check (paper in ('plain', 'kraft', 'crumpled', 'vstripes', 'hstripes', 'checks', 'polka', 'diagonal', 'waves', 'confetti', 'grain', 'stars', 'hearts', 'scales', 'zigzag', 'graph', 'linen', 'leaves', 'clouds'));
