-- The unicorn is retired (todos that had it keep the butterfly); stickers for vacations, flights, trips,
-- weddings, games, shopping, gifts, birthdays, parties, school and work are added.
alter table public.todo_frames drop constraint todo_frames_frame_check;
update public.todo_frames set frame = 'butterfly' where frame = 'unicorn';
alter table public.todo_frames add constraint todo_frames_frame_check
  check (frame in ('marker', 'dashed', 'tape', 'double', 'stars', 'flowers', 'glitter',
                   'paperclip', 'washi', 'fire', 'heart', 'corners', 'seal', 'coffee',
                   'pushpin', 'binder', 'stitched', 'stamp', 'rainbow', 'polaroid', 'ribbon', 'moon', 'sun',
                   'butterfly', 'sunflower', 'vacation', 'flight', 'trip', 'wedding', 'sport', 'shopping',
                   'gift', 'birthday', 'party', 'school', 'work'));
