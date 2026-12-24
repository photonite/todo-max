-- 27 more sticker frames, for everyday life, errands, fun and the seasons. The rainbow sticker is not the rainbow border.
alter table public.todo_frames drop constraint todo_frames_frame_check;
alter table public.todo_frames add constraint todo_frames_frame_check
  check (frame in ('marker', 'dashed', 'tape', 'double', 'stars', 'flowers', 'glitter',
                   'paperclip', 'washi', 'fire', 'heart', 'corners', 'seal',
                   'pushpin', 'binder', 'stitched', 'stamp', 'rainbow', 'polaroid', 'ribbon', 'moon', 'sun',
                   'butterfly', 'sunflower', 'vacation', 'flight', 'trip', 'wedding', 'sport', 'shopping',
                   'gift', 'birthday', 'party', 'school', 'work',
                   'urgent', 'idea', 'done', 'deadline',
                   'home', 'cleaning', 'plant', 'key', 'paw', 'cat', 'piggy', 'health', 'gym', 'coffee', 'pizza',
                   'calendar', 'call', 'mail', 'place', 'car', 'shopping-cart', 'book',
                   'movie', 'music', 'camera', 'trophy', 'rocket',
                   'christmas', 'snow', 'rain', 'rainbow-sticker'));

alter table public.board_cards drop constraint board_cards_shared_frame_check;
alter table public.board_cards add constraint board_cards_shared_frame_check
  check (shared_frame in (
    'marker', 'dashed', 'tape', 'double', 'stars', 'flowers', 'glitter',
    'paperclip', 'washi', 'fire', 'heart', 'corners', 'seal', 'pushpin',
    'binder', 'stitched', 'stamp', 'rainbow', 'polaroid', 'ribbon', 'moon', 'sun',
    'butterfly', 'sunflower', 'vacation', 'flight', 'trip', 'wedding', 'sport',
    'shopping', 'gift', 'birthday', 'party', 'school', 'work',
    'urgent', 'idea', 'done', 'deadline',
    'home', 'cleaning', 'plant', 'key', 'paw', 'cat', 'piggy', 'health', 'gym', 'coffee', 'pizza',
    'calendar', 'call', 'mail', 'place', 'car', 'shopping-cart', 'book',
    'movie', 'music', 'camera', 'trophy', 'rocket',
    'christmas', 'snow', 'rain', 'rainbow-sticker'
  ));
