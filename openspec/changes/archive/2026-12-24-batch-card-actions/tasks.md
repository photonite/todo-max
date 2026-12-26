# Tasks

## 1. Batch placement on the server

- [x] 1.1 Add a migration creating `place_cards(p_todo_ids uuid[], p_from text, p_to text)` returning `(todo_id, outcome)` with `done`/`already`/`skipped`, covering personal places and shared boards, catching only privilege and row-level-security errors per card (design 3); verify with a database test that a disallowed shared-board card is `skipped` while the others are `done`, and that an already-placed card is `already`
- [x] 1.2 Add a mutation in `src/lib/todos/` and a route under `src/app/api/form-saves/` that validates every id and place and caps a batch at 200 ids; verify with route tests for a valid batch, a bad place (400), an over-cap batch (400) and the per-card outcomes being returned
- [x] 1.3 Add the client in `src/lib/form-operations/` that sends a batch through the save queue and splits selections over 200 into ordered calls; verify with a client unit test of the request body and the split

## 2. Select mode on the board

- [x] 2.1 Add `BoardSelectionProvider` (selecting, selected ids, reset when the board changes) beside `BoardDeletionProvider`; verify with a unit test that switching boards clears the selection
- [x] 2.2 Add the select toggle glyph to the board header, Unsorted included, with an aria-label and a tooltip, and Escape handling (closes the confirmation first, then select mode); verify in the e2e spec (the project's component tests render static markup only, so interaction is checked in the browser)
- [x] 2.3 In `bricks.tsx` turn drag off in select mode, and in `todo-row.tsx` render the note as an `aria-pressed` toggle with a selected look, hiding pin, checkbox and delete; Shift- or Cmd-click on a note starts select mode with it selected; verify in the e2e spec for tap, keyboard Space, Shift-click and no drag handle

## 3. Action bar and confirmation

- [x] 3.1 Lift the board row from the card screen's `Picker` into a shared `BoardChoice` (single-pick in the bar, multi-toggle on the card screen); the bar adds a new-board row using `boardForCards`; verify the existing e2e suites for the card screen's board menu still pass, and single-pick in the batch e2e spec
- [x] 3.2 Build the action bar: count, select all visible (respecting filters), clear, and Move, Add, Take off and Delete/Leave as glyphs; Move and Take off hidden on Unsorted; actions disabled when nothing is selected; the bar stays in view on phones and reads right to left; verify in the e2e spec for Unsorted, select all and the disabled state
- [x] 3.3 Build the single in-place confirmation: always for Delete/Leave (counts to delete and to leave), only on expected skips for Move/Add/Take off, with the warning line, an acted-on count in the button, and no button when nothing is allowed; skips computed from card role and board role (design 4); verify the skip rules with unit tests (`selection.test.ts`) and the warning, count and delete confirmation in the e2e spec
- [x] 3.4 Add the strings for the toggle, bar, confirmation and toast to every locale in `messages/`, using "papelitos" for cards in Spanish; verify with the existing message-completeness check

## 4. Results and Undo

- [x] 4.1 Wire Move, Add and Take off to the batch client with cards shown in their new places at once, put back on failure; show a toast with acted-on and skipped counts; end select mode after the action; verify the toast and the cards leaving at once in the e2e spec
- [x] 4.2 Undo sends the inverse batch with only the `done` ids (design 5); verify with a test that an add where one card was `already` there undoes only the other
- [x] 4.3 Add `removeMany` to `BoardDeletionProvider`: hide all, one toast and Undo for owned cards, commit each delete when the window ends or on page hide, send leaves at once (design 6); verify batch undo-in-window in the e2e spec and the single-card window in `delete-from-board.spec.ts`

## 5. Integration

- [x] 5.1 Add an e2e spec (`e2e/batch-card-actions.spec.ts`) covering: select by toggle, move cards to another board and undo, add from Unsorted, partial take off on a shared board with the warning, and batch delete with undo; verify it passes
- [x] 5.2 Run the full test suite once before committing and verify it passes
