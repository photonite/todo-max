## 1. Database

- [x] 1.1 Migration: add `kind` to `todos` (default `todo`, checked), make `status` nullable with the check tying it to the kind, and the check that only a todo has a due date
- [x] 1.2 `guard_todo`: a note takes no initial status, cannot change status, and `kind` changes only through the function below; `add_subtask` takes a kind
- [x] 1.3 `set_card_kind` for someone who manages the card (note to todo opens it; todo to note clears status, due date and assignees), with an activity row for the change
- [x] 1.4 Assignment and invite-assign functions refuse a note; check `claim_due_emails`, `todo_overview` and the activity trigger with notes
- [x] 1.5 pgTAP tests for the rules above, including nesting of every kind in every kind and the depth limit across kinds

## 2. Capabilities table and data

- [x] 2.1 `src/lib/todos/kinds.ts` with the kinds and what each can do, and a unit test that every kind is accepted by the database check
- [x] 2.2 `Status | null` in the row and todo types, and every reader asks the table; the compiler lists what is left
- [x] 2.3 Filters: the `note` group, its choice and count; sort puts notes after dated cards; `splitDone` and the "all done" state; progress counts only todos

## 3. Actions

- [x] 3.1 `createTodo` and `addSubtask` take a kind; validation has no due date for a note
- [x] 3.2 An action to change a card's kind, with the warning handled in the UI

## 4. Interface

- [x] 4.1 The pad offers a todo or a note, and the note form has no due date
- [x] 4.2 A note on the board and on its screen: no checkbox, no due date, no status, no assign control; sub-item rows show notes as plain lines and the add row offers both kinds
- [x] 4.3 Changing kind from the card, with the warning for todo to note
- [x] 4.4 Strings in English, Spanish and Arabic; check right-to-left

## 5. Tests and wrap-up

- [x] 5.1 Unit tests for filters, sort, counts and the capabilities table
- [x] 5.2 A browser suite: create a note, a note under a todo, a todo under a note, comment on a note, change kind both ways, the Notes filter, due sort
- [x] 5.3 Run the affected suites and the whole check once, sync the specs and archive
