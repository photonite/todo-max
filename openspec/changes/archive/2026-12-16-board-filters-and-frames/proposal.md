# Proposal

## Why

Once a board holds more than a dozen shared todos there is no way to see only what is mine, what is in progress or what is someone else's. And the only visual marks on a todo, color and paper, belong to its owner, so nobody can highlight a todo for themselves.

## What Changes

- Three filters in the header, left of the notifications and profile controls: status (to do, doing, done), owner, and who it is for (people, or nobody). They are icons, and an active one shows its value. On a phone they are behind a single filter icon.
- "For" matches a todo when it or anything under it is assigned to the chosen person.
- Filters combine, last for the browser tab, and can be cleared in one step.
- A frame for a todo's note: marker, dashed, tape or double. It is private to the person who sets it, like a pin, and anyone on the todo can set their own.
- Color, paper and frame move behind one 🎨 control on the todo screen. People who don't own the todo see only the frame choices there.

Depends on `visual-refresh` for the header. Out of scope: text search, sorting, saved views, filtering by color or frame.

## Capabilities

### New Capabilities
- `board-filters`: narrowing the board by status, owner and assignee.
- `todo-frames`: a private frame a person puts on a todo's note.

### Modified Capabilities
- `todos`: where color and paper are chosen, and what fits on a phone's todo screen.

## Impact

- New table `todo_frames` with row-level security, one migration.
- `TODO_COLUMNS`, the todo view model, the board layout, `todo-row`, `todo-screen`, a new filter bar component, one server action.
- No new dependencies.
