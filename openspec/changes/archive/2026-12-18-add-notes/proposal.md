## Why

Everything on a board is a todo: it has a status, can be due, can be assigned and can be completed. Some things people want to keep on a board are not things to finish: a plan, a list of ideas, background for a trip. They need the same sticky card, with comments, edits, sharing, boards and things inside it, without a checkbox or a deadline. Later there may be more kinds, so the kind of a card should be a first-class idea, not a flag.

## What Changes

- Every card has a **kind**: `todo` (what exists today) or `note`. Existing cards are todos. More kinds can be added later by naming them and saying what they can do.
- A **note** has no status and no due date, no checkbox, and is never done, overdue or assigned. It can be pinned, colored, framed, sized, put on a board and ordered, shared, commented on, edited, given attachments, and can hold other cards.
- Any card can hold cards of any kind: a todo can hold notes, and a note can hold sub-tasks (todos) and subnotes (notes). The nesting limit of 10 levels is shared.
- A todo's progress count (done out of total) counts only the sub-tasks that are todos.
- Creating: the pad in the header and the add row inside a card offer a todo or a note.
- A card can change kind later: a note becomes an open todo; a todo becomes a note after a warning that its status and due date are dropped.
- The status filter gains a **Notes** choice, so notes can be shown alone, and are hidden by a status filter that does not include it.
- What each kind can do is kept in one place (a table of capabilities by kind) that the board, filters, sorting, counts, emails and the database rules all consult, instead of each testing for "todo".

## Capabilities

### New Capabilities
- `card-kinds`: the kind of a card, what each kind can do, mixed nesting, creating and changing kind, and how notes appear on the board and in counts, sorting and notifications.

### Modified Capabilities
- `board-filters`: the status filter has a Notes choice and treats cards without a status.
- `todos`: creating from the list offers a todo or a note.

## Impact

- Database: a `kind` column on `todos` with a check on the allowed values; `status` becomes nullable and is tied to the kind; functions `add_subtask` (takes a kind), `guard_todo` (kind is fixed except through one function, notes cannot change status or have a due date or assignees) and a new function to change a card's kind; assignment functions refuse notes. Existing rows become todos, so nothing changes for current data.
- App: the table of capabilities by kind; `createTodo`, `addSubtask` and a new action to change kind; the board note, todo screen, sub-item rows, filters, sort, counts, new-card pad and strings in English, Spanish and Arabic.
- Out of scope: a new kind beyond note, renaming the `todos` table, assigning notes, and recurring or templated notes.
