# Proposal

## Why

Sticking a new card always opens its own screen, so writing several cards in a row means closing each one and pressing the pad again. Most cards are captured in one go and never need sharing or attachments straight away; people who do want that should ask for it.

## What Changes

- On the new-card sheet, **Enter in the title** (and the primary "Stick it") sticks the card and stays on the board: the sheet closes and the note drops onto the board while it saves. It no longer opens the card.
- **Cmd/Ctrl+Enter** and a new "stick and write another" icon stick the card and re-arm the same sheet: empty fields, the next pad color, the todo/note kind kept, the title focused.
- A new "stick and open" icon sticks the card and opens its screen, which is what Stick it does today. Only this path seeds and opens the card page.
- The bottom row of the new-card sheet becomes four drawn, colored icons: cancel, open, write another and Stick it. Each has a tooltip and an accessible name; the names "Cancel" and "Stick it" are unchanged.
- The hint "Once it's stuck you can share it, attach files and add subtasks." is removed.
- The sheet reopened by Recover draft behaves the same way.
- **BREAKING (behavior):** submitting a new card no longer opens it by default. E2E specs that stick a card and then expect its screen need to open it explicitly.

Out of scope: the row for adding a card inside another card, editing a card, selecting several cards, moving cards between boards.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `form-operations`: "A draft card is created by its submission" no longer says the card opens at once; it opens only when the person chose to open it. Adds the stay and write-another outcomes.
- `card-kinds`: "Creating a todo or a note" gains the three outcomes for a new card, and its scenario "Sharing and attaching on a new note" now starts from the opened card.

## Impact

- `src/app/_components/new-todo.tsx` (`NewTodoDialog`: branches on the submit mode, re-arms the sheet, and the pad's `turn()`).
- `src/app/_components/todo-form.tsx` (a submit mode, the three controls, Cmd/Ctrl+Enter, the removed hint, the guard that closes the form when its operation leaves the list).
- `src/app/_components/operation-status.tsx` uses `NewTodoDialog` for Recover draft; its behavior follows the new default.
- `messages/en.json`, `messages/es.json`, `messages/ar.json`: two tooltips and labels added, `afterCreateHint` removed.
- E2E: `e2e/inline-edit.spec.ts` (the hint and card opening), and specs that stick a card and expect `/t/<id>`, such as `notes.spec.ts` and `board-style-popover.spec.ts`.
- No database, API or route change: the same `POST /api/form-saves/todos` is used.
