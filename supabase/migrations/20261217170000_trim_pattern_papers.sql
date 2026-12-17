-- Scales, zigzag and graph are retired; their notes become plain. Only top-level todos are updated: their subtasks follow.
alter table public.todos drop constraint todos_paper_check;
update public.todos set paper = 'plain' where paper in ('scales', 'zigzag', 'graph') and parent_id is null;
alter table public.todos add constraint todos_paper_check
  check (paper in ('plain', 'kraft', 'crumpled', 'vstripes', 'hstripes', 'checks', 'polka', 'diagonal', 'waves', 'confetti', 'grain', 'stars', 'hearts', 'linen', 'leaves', 'clouds'));
