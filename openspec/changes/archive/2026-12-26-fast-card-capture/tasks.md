# Tasks

## 1. Submit modes in the form

- [x] 1.1 In `todo-form.tsx`, read a submit mode (`stay` default, `again`, `open`) from the submit event's submitter, pass it to `tracked.onSubmitted`, and keep the primary button first in the DOM. Verify with a unit test that Enter in the title and the primary button give `stay`, and that each of the other two buttons gives its own mode.
- [x] 1.2 Add drawn, colored glyphs for stick, write another, open and cancel; on the create sheet make all four icon buttons with `aria-label`, `data-tooltip` and `data-mode`, keeping the accessible names "Stick it" and "Cancel"; remove the `after-create-hint` paragraph. Verify in the browser that the bottom row shows the four icons, in order Cancel, open, write another, Stick it, with no visible text, and that the hint is gone.
- [x] 1.3 Add Cmd/Ctrl+Enter on the form, calling `requestSubmit` with the `again` button, from the title and from the description. Verify with a test that Enter alone in the description still inserts a line break, and that Cmd+Enter in a blank-title draft shows the validation error and creates nothing.

## 2. The new-card dialog

- [x] 2.1 In `new-todo.tsx`, branch `onSubmitted` on the mode: `stay` adds the pending tile, closes and runs `onSaved`; `open` keeps today's seed, cookie, `OPEN_FRESH` and `router.push`. Verify a stay submission leaves the URL on the board and adds a tile, and an open submission still opens `/t/<id>`.
- [x] 2.2 Limit the `onFailed` clearing of `freshSeeds` and the `fresh-card` cookie to the draft that was opened, and by its id. Verified by reading, since a seed race is not reproducible in a browser test, and by the failed-stay-save test in `non-blocking-saves.spec.ts`, which still offers Recover draft.
- [x] 2.3 Add `again`: add the tile, run `onSaved` (the pad turns, filters clear), and remount the form with a `key` counter, a fresh `initial` (empty fields, the new pad color, the kind kept), a scope per draft, and the title focused. Verify the sheet stays open and empty in a new color, with the same kind and a focused title.
- [x] 2.4 Confirm an earlier card's save landing, or failing, leaves a half-typed second draft open and unchanged, and that an empty fresh draft closes without the unsaved-changes prompt. Verify in the browser spec (4.3), as there is no component test setup, with a slow and then a failing save.
- [x] 2.5 Check Recover draft in `operation-status.tsx` follows the new behavior with no change to that file. Verified by the existing recover-and-stick test in `board-style-popover.spec.ts`, which recovers a failed note and sticks it from the sheet.

## 3. Messages and specs

- [x] 3.1 Add the tooltip and label keys for the two controls to `messages/en.json`, `es.json` and `ar.json` (Argentine Spanish, voseo, "papelito" for notes as elsewhere), and delete `afterCreateHint` from all three. Verify the three files have the same keys (compare their sorted key lists) and the type check passes.
- [x] 3.2 Run `openspec validate fast-card-capture` and confirm it passes.

## 4. End-to-end specs

- [x] 4.1 Update `e2e/inline-edit.spec.ts` for the removed hint and for the card opening only through the open control. Verify the spec passes.
- [x] 4.2 Update the specs that stick a card and then expect its screen (`notes.spec.ts`, `board-style-popover.spec.ts`, `board-sharing.spec.ts`, `shared-board-presentation.spec.ts`, `non-blocking-saves.spec.ts`) to use the open control where they need the card, and to expect the board otherwise. Verify each spec passes.
- [x] 4.3 Add an e2e scenario for write-another: stick three cards in a row with Cmd+Enter, then close and see three notes on the board. Verify it passes.
- [x] 4.4 Run the full suite once with the quiet one-build runner before committing. Verify it is green.
