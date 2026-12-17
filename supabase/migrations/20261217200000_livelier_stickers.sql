-- Vines is replaced by livelier stickers: butterfly, bee, ladybug, unicorn and sunflower.
alter table public.todo_frames drop constraint todo_frames_frame_check;
update public.todo_frames set frame = 'butterfly' where frame = 'vines';
alter table public.todo_frames add constraint todo_frames_frame_check
  check (frame in ('marker', 'dashed', 'tape', 'double', 'stars', 'flowers', 'glitter',
                   'paperclip', 'washi', 'fire', 'heart', 'corners', 'seal', 'coffee',
                   'pushpin', 'binder', 'stitched', 'stamp', 'rainbow', 'polaroid', 'torn', 'ribbon', 'moon', 'sun',
                   'butterfly', 'bee', 'ladybug', 'unicorn', 'sunflower'));
