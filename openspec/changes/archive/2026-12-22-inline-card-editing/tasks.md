# Tasks

## 1. The create save returns the new card's id

- [x] 1.1 Add a migration that lets both create functions take the card's id, and have the create mutation and `/api/form-saves/todos` return `id` for both personal and shared boards; verify with a test in `route.test.ts` for each
- [x] 1.2 Read that id in the tracked create save's result and pass it to the caller on success; verify with a client test and that `pending-notes` still lands without a jump

## 2. In-place editing of a saved card

- [x] 2.1 Make title, description and due date on the card screen click-to-edit for anyone on the card, and plain text for viewers who cannot; verify with e2e (the repo has no DOM test setup); every card reader can edit, so there is no read-only role to test
- [x] 2.2 Save a field on blur (Enter in the title), revert on Escape, and send nothing when unchanged, using `updateTodo` for title and due date and `updateDescription` for the description; verify with tests for each of the four behaviours
- [x] 2.3 Give each field its own tracked scope so a later edit supersedes an earlier save, with the syncing cue and pending value kept when the card is closed and reopened; verify with the "two quick edits" and "closing before the save finishes" scenarios in tests
- [x] 2.4 Show validation, failure and `descriptionVersion` conflict on the failing field only, keeping the typed text with retry or recover; rework `edit-note-recovery` for it; verify with tests for failure, conflict and "another field is unaffected"
- [x] 2.5 Remove `mode: "edit"`, the whole-card Edit/Save/Cancel controls and the hiding of the card's other parts; verify the people, attachments, subtasks and comments stay visible while a field is edited and the unused code is gone

## 3. Draft card

- [x] 3.1 Add a hint to the draft that sharing, attachments and subtasks come once the card is created, in every locale; verify in the browser that it shows for a todo and a note
- [x] 3.2 Close the draft at once and open the new card's screen from what was written, with bars only for what is still loading, while the save runs; leave the title without creating; verify with e2e for a slow save, description-first and tabbing out of the title
- [x] 3.3 Dismissing a draft creates nothing; verify with e2e
- [x] 3.4 A failed draft save shows in the save activity with Recover draft; verify with a failed-create e2e
- [x] 3.5 Make sure the add-card row inside a card still creates through its own flow and is unaffected; verify the subtask specs still pass

## 4. Text and end-to-end checks

- [x] 4.1 Update translations in every locale for the removed Edit, Save and Cancel text and the new hints and errors; verify the locale key checks pass
- [x] 4.2 Update the e2e flows that create or edit a card through the old form, and add one that creates a card, attaches a file, adds a subtask and shares it from the draft; verify the targeted e2e suites pass
- [x] 4.3 Run `openspec validate inline-card-editing --strict`, then the full test run once before committing; verify both pass
