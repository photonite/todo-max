# Tasks

## 1. The "more" menu

- [x] 1.1 Add the strings for the "more" button (with and without an unread count), Select notes, Sort, Notifications and People to `messages/en.json`, `messages/es.json` and `messages/ar.json`, and verify the type check passes and each locale has every key
- [x] 1.2 Add a `MoreMenu` client component: a `popover="auto"` `.menu` with a glyph-only trigger (`aria-label`, tooltip, `aria-expanded`) and rows that are a glyph with a label, shown below 640px only; verify on a 375px viewport that it opens as a bottom sheet and closes on Escape and on a press outside, with focus back on the button
- [x] 1.3 Put `MoreMenu` in the header in `src/app/(app)/board-list.tsx` between search and the account button, and hide the select toggle, the sort button and the bell button below 640px while keeping their popovers mounted; verify on a 375px viewport that the row shows only the pad, the name, search, "more" and the avatar, that a desktop viewport looks as before, and that opening search still hides "more" and the avatar on a phone
- [x] 1.4 Add a browser test for the phone header row and for the wide header being unchanged, and verify it passes

## 2. The menu rows

- [x] 2.1 Select notes row: start select mode and close the menu; verify with a browser test on a 375px viewport that the action bar shows with nothing selected
- [x] 2.2 Sort row: show the current sort, and open `sort-menu` after closing the menu (design decision 2); verify with a browser test that the sort sheet replaces the "more" sheet and that choosing a sort reorders the board
- [x] 2.3 Notifications row and unread mark: the row shows the count, the "more" button carries a dot and says the count in its label while the count is above zero, and the row opens `notifications-menu`; verify with a browser test that opening it clears the count and the dot
- [x] 2.4 Update the `select-toggle`, `sort` and notifications selectors in existing browser tests that run at phone width, so they go through "more"; verify the affected suites pass

## 3. The board's people on a phone

- [x] 3.1 Hide `BoardPeople` below 640px and add the shared glyph after the board name on shared boards (`aria-hidden`); verify on a 375px viewport that the notes start under the header and the name still says it is shared to a screen reader
- [x] 3.2 Add the People row, first in the menu and only on shared boards: up to three photos, owner first, and the number of people, opening the sharing tab through the `SHARE` event; verify with a browser test (`e2e/board-sharing.spec.ts`, and `e2e/board-search.spec.ts` for the personal board) that it opens the sharing tab and that a personal board has no People row
- [x] 3.3 Verify `e2e/board-people.spec.ts` still passes at desktop width, where the tags stay above the cards

## 4. Long press to select

- [x] 4.1 In `src/components/board/bricks.tsx`, add a touch-hold detector that starts select mode with the held note selected when the finger lifts without moving, and swallow the click that follows (design decision 5); verify with a browser test using touch that a still hold selects the note, does not open it, and does not change its pin or done state
- [x] 4.2 Show the note being picked up when the hold completes (lift and shadow, `navigator.vibrate(10)` where it exists, no motion under reduced motion); verify on a 375px viewport with a screenshot taken mid-hold
- [x] 4.3 Make the still hold work where notes are not dragged (another sort, or a filter on), with the detector not depending on the drag sensor (design decision 6); verify with a browser test on a board sorted by newest
- [x] 4.4 Verify that a hold and move still drags on a board in custom order, that a short tap still opens a note, and that `e2e/batch-card-actions.spec.ts` passes
- [x] 4.5 End select mode when the last selected card is unselected (`selectionReducer`), with the keyboard focus moved to that card; verify with a unit test in `src/lib/todos/selection.test.ts` and browser checks by touch and keyboard in `e2e/board-search.spec.ts`

## 5. Integration

- [x] 5.1 Check the phone header and the "more" menu in Arabic (right to left) and Spanish at 375px with screenshots, and verify nothing overflows and the dot and count sit on the right side for the language
- [ ] 5.2 Try the long press, the back gesture on the "more" menu, and scrolling a long board on a real phone, and note anything that differs from the design
- [x] 5.3 Run the full check once before the commit, and verify it passes

## Workflow follow-up

- Archive the change after it is merged.
