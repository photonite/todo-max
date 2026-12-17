-- The torn edge frame is retired; todos that had it lose their frame.
alter table public.todo_frames drop constraint todo_frames_frame_check;
delete from public.todo_frames where frame = 'torn';
alter table public.todo_frames add constraint todo_frames_frame_check
  check (frame in ('marker', 'dashed', 'tape', 'double', 'stars', 'flowers', 'glitter',
                   'paperclip', 'washi', 'fire', 'heart', 'corners', 'seal', 'coffee',
                   'pushpin', 'binder', 'stitched', 'stamp', 'rainbow', 'polaroid', 'ribbon', 'moon', 'sun',
                   'butterfly', 'unicorn', 'sunflower'));
