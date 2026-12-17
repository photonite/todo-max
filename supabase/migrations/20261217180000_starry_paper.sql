-- The star paper is called starry, so its name does not clash with the star frame. Only top-level todos are updated: their subtasks follow.
alter table public.todos drop constraint todos_paper_check;
update public.todos set paper = 'starry' where paper = 'stars' and parent_id is null;
alter table public.todos add constraint todos_paper_check
  check (paper in ('plain', 'kraft', 'crumpled', 'vstripes', 'hstripes', 'checks', 'polka', 'diagonal', 'waves', 'confetti', 'grain', 'starry', 'hearts', 'linen', 'leaves', 'clouds'));
