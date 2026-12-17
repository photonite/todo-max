-- Eleven more frames: pushpin, binder, stitched, stamp, rainbow, polaroid, torn, ribbon, vines, moon and sun.
alter table public.todo_frames drop constraint todo_frames_frame_check;
alter table public.todo_frames add constraint todo_frames_frame_check
  check (frame in ('marker', 'dashed', 'tape', 'double', 'stars', 'flowers', 'glitter',
                   'paperclip', 'washi', 'fire', 'heart', 'corners', 'seal', 'coffee',
                   'pushpin', 'binder', 'stitched', 'stamp', 'rainbow', 'polaroid', 'torn', 'ribbon', 'vines', 'moon', 'sun'));
