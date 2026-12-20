# Design

## Decisions

- **Frame ids:** `urgent`, `idea`, `done`, `deadline`. Added to `FRAMES` and `STICKER_FRAMES` so existing helpers (`frameKind`, `isFrame`) pick them up.
- **Database:** one migration drops and recreates the frame check on `todo_frames` and the `shared_frame` check on the shared board data table with the four ids added. It only widens, so existing rows stay valid. It reaches production on the next `main` push.
- **Drawings:** CSS only, in the style of the existing stickers: a coloured border plus a corner mark. Urgent is a red circle with a white exclamation on a red border; idea a yellow bulb on a warm border; done a green circle tick on a green border; deadline a clock face on a blue-grey border. The mark sits on a corner like the seal and never over the title area.
- **Picker:** they join the sticker group on the existing 8-column compact grid.
- **Names:** `frames.urgent`, `frames.idea`, `frames.done`, `frames.deadline` in en/es/ar (Spanish in the vos register is not needed for single words: Urgente, Idea, Hecho, Fecha límite; Arabic: عاجل، فكرة، تم، موعد نهائي).

## Risks

- A frame named "done" can contradict a todo's real status. It is a visual label only and does not change status; the picker label keeps it neutral ("Done" tick).
