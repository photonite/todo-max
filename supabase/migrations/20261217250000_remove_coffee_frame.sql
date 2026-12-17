-- The coffee stain frame is retired; todos that had it lose their frame.
alter table public.todo_frames drop constraint todo_frames_frame_check;
delete from public.todo_frames where frame = 'coffee';
alter table public.todo_frames add constraint todo_frames_frame_check
  check (frame in ('marker', 'dashed', 'tape', 'double', 'stars', 'flowers', 'glitter',
                   'paperclip', 'washi', 'fire', 'heart', 'corners', 'seal',
                   'pushpin', 'binder', 'stitched', 'stamp', 'rainbow', 'polaroid', 'ribbon', 'moon', 'sun',
                   'butterfly', 'sunflower', 'vacation', 'flight', 'trip', 'wedding', 'sport', 'shopping',
                   'gift', 'birthday', 'party', 'school', 'work'));
