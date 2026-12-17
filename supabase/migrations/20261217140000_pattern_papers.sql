-- The beehive paper is retired (its notes become plain); blueprint, polka, diagonal, waves, confetti, grain and torn are added.
alter table public.todos drop constraint todos_paper_check;
update public.todos set paper = 'plain' where paper = 'hex' and parent_id is null;
alter table public.todos add constraint todos_paper_check
  check (paper in ('plain', 'dotted', 'kraft', 'crumpled', 'vstripes', 'hstripes', 'checks', 'blueprint', 'polka', 'diagonal', 'waves', 'confetti', 'grain', 'torn'));
