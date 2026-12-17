## 1. Database

- [x] 1.1 Migration: `todo_positions` with primary key (user_id, todo_id), cascade deletes, row level security for the owner of the row only, and `board_preferences` (one row per person with the sort, checked against the allowed values)
- [x] 1.2 pgTAP tests: a user reads and writes only their own rows, rows go with the note, a bad sort value is refused

## 2. Ordering

- [x] 2.1 `orderTodos(todos, sort, positions)` in `src/lib/todos/order.ts`: newest, oldest, due date (no date last), title, custom; pinned always first; unpositioned notes first among the unpinned
- [x] 2.2 Unit tests for each sort, for pinned first in every sort, and for custom order with unpositioned notes
- [x] 2.3 `moveNote`: the order after a drag, with the pinned line held, and its unit tests

## 3. Server

- [x] 3.1 Actions to set the sort and to save an arranged order (one upsert, pinned notes first), keeping the user's own rows only
- [x] 3.2 Pin and unpin give the note a position at the end of the pinned, or top of the unpinned

## 4. Interface

- [x] 4.1 A sort menu next to the filters, remembered per person, and reachable while a filter is on
- [x] 4.2 Dragging with dnd-kit in the board: mouse, long press on touch, keyboard arrows; only without filters; switches the sort to custom; updates first and rolls back on failure
- [x] 4.3 Large and small notes drag correctly in the brick layout; a drag cannot cross the pinned line

## 5. Dropping across the pinned line

- [x] 5.1 `board_preferences.drop_pins` and the setting in the sort menu
- [x] 5.2 Blocked: no note moves, the dragged note shows it cannot go there, and letting go puts it back
- [x] 5.3 Pin and unpin by dropping, with the mark while dragging, a stronger one for a subtask leaving the board, and a message with Undo

## 6. Verification

- [x] 6.1 Run lint, tsc, unit tests, the database tests and the browser suites once; add browser checks for sort, drag, keeping the custom order across sorts and the pinned line
