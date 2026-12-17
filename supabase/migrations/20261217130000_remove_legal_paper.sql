-- Legal pad paper is retired; notes that used it become plain.
alter table public.todos drop constraint todos_paper_check;
update public.todos set paper = 'plain' where paper = 'legal' and parent_id is null;
alter table public.todos add constraint todos_paper_check
  check (paper in ('plain', 'dotted', 'kraft', 'crumpled', 'vstripes', 'hstripes', 'checks', 'hex'));
