## Context

The board is ordered by `orderTodos` in `src/lib/todos/order.ts`: pinned first, then newest. Pins are per user (`todo_pins`), notes are laid out as bricks in `bricks.tsx`, and filters live in `filters.tsx`. Shared notes appear on several boards, so any arrangement has to be per user.

## Goals / Non-Goals

**Goals:** several sorts, a saved custom order, pinned always first, drag by mouse, touch and keyboard.
**Non-Goals:** shared or team-wide order, ordering inside subtasks, dragging while a filter is on.

## Decisions

- **A table, not a column.** `todo_positions(user_id, todo_id, position)`, primary key on the pair, row level security on `user_id = auth.uid()`. A column on `todos` would reorder the board for everyone a note is shared with. Rows are deleted with the note and with the user (`on delete cascade`).
- **A drag saves the whole order.** The notes still to do are numbered 0, 1024, 2048... in the order shown, in one request, so there are no gaps to run out of and no neighbours to compute on the server. The server keeps pinned notes first.
- **The sort choice is a row in `board_preferences`** (one per person, no row means newest), because people cannot update their profile row. It follows the person across devices. Custom order is independent of it: switching sorts never writes to `todo_positions`.
- **Ordering is a pure function** `orderTodos(todos, sort, positions)` with pinned first as the first key in every sort. A note with no position sorts before the arranged ones on its side of the pinned line, newest first, which is the rule for new notes.
- **Dragging** uses dnd-kit (mouse, touch with a press delay, and keyboard sensors). The list is a flat order; the brick grid only lays it out. Sorted another way, a drop moves the note within the person's custom order (kept as its own list) to before the note it was dropped in front of, and the board then shows custom order, so the saved arrangement is changed by one note only. A visually hidden handle on each note carries the keyboard drag. Letting go over a note's link must not follow it.
- **Filters on means no dragging,** so the neighbours are always visible ones.
- **Pin and unpin** change the position in the same action: a pinned note goes to the end of the arranged pinned notes, and an unpinned note loses its position so it is not arranged yet.

## Risks / Trade-offs

- Dragging inside the brick grid: notes differ in height, so the drop target is the nearest note, not a row. Mitigation: use the flat list order and test with large and small notes.
- A long press on touch competes with scrolling. Mitigation: a press delay with a small movement tolerance.
- Many writes while dragging. Mitigation: one write on drop.
- Saving the whole order writes a row per note. Mitigation: one upsert, and a limit of 2000 notes.
