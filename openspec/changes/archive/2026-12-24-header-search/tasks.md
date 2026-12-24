# Tasks

## 1. Pin by dropping, always

- [x] 1.1 In `bricks.tsx`, remove the `dropPins` prop and every `blocked` branch, so a drop across the line always pins, unpins or leaves. Verify in `e2e/notes.spec.ts` that dragging an unpinned note over a pinned one pins it with Undo offered, and that the blocked-drag test is removed.
- [x] 1.2 Remove `PinMode`, `PinChoices`, `PinIcon`, `useDropPins` and `ViewOptions` from `sort-menu.tsx`, drop `dropPins` from `SortMenu`, and stop reading `drop_pins` in `board-list.tsx`. Verify the type check passes and the header shows no pin button at desktop or phone width.
- [x] 1.3 Remove the `drop-pins` form-save route, its mutation in `board-mutations.ts`, its case in `e2e/form-save-transport.spec.ts`, and the `pinMode` messages in en, es and ar. Leave the column. Verify `grep -rn "drop-pins\|pinMode\|dropPins" src e2e messages` finds nothing, and the three message files have the same keys.

## 2. Matching on the board

- [x] 2.1 In `search.ts`, add a matcher over the board's cards: given the notes' cards (the note and each subtask at any depth, each with title and description) and a query, return the matching note ids and, per note, the subtask ids that hit, using `fold` and `words`. Verify with unit tests: words in any order, accents and Arabic variants, a match only through a deep subtask's title, a match only through a subtask's description, an empty query matching nothing.
- [x] 2.2 In `board-list.tsx`, build those cards for each note on the board, with descriptions cut to 2,000 characters as in `search-data.ts`, and pass them to `Filters`. Verify by reading the page payload on a board with subtasks that each note carries its subtasks' titles and cut descriptions, and nothing from other boards.
- [x] 2.3 Add the search store in `board-search.tsx` (`todo-max:search`, `{ board, text }`, read empty on another board), `useNarrowed()` for filters or text, and have `Bricks` use it to turn dragging off. Verify with a unit test that text saved on one board reads empty on another, and that the filter selection is untouched by it.
- [x] 2.4 Make `matches` show done notes while text is typed unless a status is chosen, and have `Filters` hide notes outside the text's matching set, combined with the filters. Verify with unit tests for done shown with text, done hidden again on clearing it, and text narrowing together with an owner filter.
- [x] 2.5 Have "clear all" clear only the filters, and give `NoMatch` a "search all boards" action to `/search?q=…&scope=all&from=<board>` while text is typed. Verify in `e2e/board-search.spec.ts` that the no-match message links every board with the text.

## 3. Marking the subtask

- [x] 3.1 Put `data-id` on the subtask rows in `todo-row.tsx` and have `Filters` add a mark rule for each hit subtask that is listed. Verify in the browser that searching "tent" marks the listed "tent" row on its note.
- [x] 3.2 Add the `SearchLine` client component under the note title, showing "↳ title" for a hit subtask the note does not draw (small note, or past the first four), and nothing without text. Verify in the browser on a small note and on a note with five subtasks matching the fifth.

## 4. The header bar

- [x] 4.1 Rewrite `SearchBox` as the header bar: the closed button (with the filter mark), and when open the field with the board's name as placeholder, the clear button, the all-boards link and the filters slot; open while the store has text for the board. Remove the popover, its results list and its scope choice. Verify in the browser that clicking search replaces the name and sort with a focused field and the filters on its right.
- [ ] 4.2 In `board-list.tsx`, put search before sort, mark the board name and sort so the bar hides them while open (one `data-searching` attribute and CSS), and show sort in the phone header. Verify at 375 px that the closed header shows search and sort side by side without sideways scrolling, and that a reload with saved text paints the bar, not the name.
- [x] 4.3 On a phone, while open, hide the new-note button, bell and account, and show a back button and the `filters-phone` button. Verify at 375 px that the field fills the bar and the back button restores the header.
- [x] 4.4 Wire the keys: Ctrl/Cmd+K opens and focuses the field (not under an open note), Escape clears and closes, Enter stays, an empty field closes on blur and a field with text does not. Verify each in the e2e spec (5.1).
- [x] 4.5 Add the bar's messages (field label, placeholder with the board, clear, close, all boards, the no-match action) in en, es (Argentine, voseo, "papelito") and ar, and remove the quick-search strings that are no longer used. Verify the three message files have the same keys and the type check passes.

## 6. Follow-ups from review

- [x] 6.1 Each wide-screen filter is its own popup (`FilterControls`); the phone panel's clear is the ✕ on the tabs' row. Verified by screenshot and `e2e/notes.spec.ts`.
- [x] 6.2 The bar and filters are unrotated paper chips covering the new-note button; header back and filter icons are paper. Verified by screenshot.
- [x] 6.3 Every board's matches lie on the board's surface with no frame; result marks match the board's. Verified by screenshot.
- [x] 6.4 Every board is the board's page at `/search?…&from=` (decision 7): the header stays mounted, the words and filters stay, back switches back, a live refresh, a reload and shared links keep the address and search again, and a back button returns to the board. Verified in `e2e/board-search.spec.ts`.
- [x] 6.6 The scope button shows this board or every board and switches to the other. Verified by screenshot and `e2e/board-search.spec.ts`.
- [x] 6.5 Matches are highlighted on the board's notes (decision 6). Verified with unit tests of `matchRanges` and `piecesOf` and the highlight ranges in `e2e/board-search.spec.ts`.

## 5. End-to-end and integration

- [x] 5.1 Add an e2e spec for board search: open with the button and with Cmd+K, type to narrow, a done todo shown while searching, a subtask marked, the text kept after opening and closing a note, cleared on another board, Escape closing, the all-boards link landing on the search page, and the phone layout at 375 px. Verify it passes.
- [x] 5.2 Update `e2e/notes.spec.ts` and any other spec using `search-open`, `search-menu`, `search-view`, `pin-mode` or `pin-menu`. Verify each passes.
- [x] 5.3 Run `openspec validate header-search --strict` and the full suite once with the quiet one-build runner before committing. Verify both are green.
