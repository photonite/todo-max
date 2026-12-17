-- Dotted becomes polka dots; blueprint and torn are retired, and their notes become plain. Only top-level todos are updated: their subtasks follow.

alter table public.todos drop constraint todos_paper_check;
update public.todos set paper = 'polka' where paper = 'dotted' and parent_id is null;
update public.todos set paper = 'plain' where paper in ('blueprint', 'torn') and parent_id is null;
alter table public.todos add constraint todos_paper_check
  check (paper in ('plain', 'kraft', 'crumpled', 'vstripes', 'hstripes', 'checks', 'polka', 'diagonal', 'waves', 'confetti', 'grain'));
