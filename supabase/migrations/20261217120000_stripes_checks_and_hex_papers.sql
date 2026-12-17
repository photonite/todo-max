-- Lined and grid paper are retired: lined becomes horizontal stripes, grid becomes checks. Striped (vertical) is renamed, and a beehive paper is added.
alter table public.todos drop constraint todos_paper_check;
update public.todos set paper = 'hstripes' where paper = 'lined' and parent_id is null;
update public.todos set paper = 'checks' where paper = 'grid' and parent_id is null;
update public.todos set paper = 'vstripes' where paper = 'striped' and parent_id is null;
alter table public.todos add constraint todos_paper_check
  check (paper in ('plain', 'dotted', 'legal', 'kraft', 'crumpled', 'vstripes', 'hstripes', 'checks', 'hex'));
