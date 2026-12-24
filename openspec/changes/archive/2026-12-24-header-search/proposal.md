# Proposal

## Why

Finding a card on the open board takes a detour: the search button opens a popover of matches from every board, each one a jump away, while the filters that narrow the board sit in the same popover. The header also carries a pin-mode button whose "blocked" default mostly gets in the way. Searching should narrow the board you are looking at, as you type, the way the filters already do.

## What Changes

- **BREAKING** The pin-mode button and its choice are removed. Dropping a note across the pinned line always pins or unpins it; the "blocked" behaviour is gone.
- The search button moves to the left of the sort button.
- Clicking search (or Ctrl/Cmd+K) turns the header into a search bar: the field replaces the new-note button, the board name and the sort button, with the status, owner and for filters on its right. On a phone the field takes the whole bar, with a back button and the existing filters button; the bell and account step aside.
- Typing narrows the board's own notes live, as one more filter. Done cards match while there is text. A note matches through its own title or description, or a subtask's title or description; a matching subtask is marked on its note, or named on an extra line when the note does not show it.
- The search text belongs to the board it was typed on: it survives opening a note and reloading, and is cleared when the board changes. Escape or the back button clears it and closes the bar; an empty field closes when focus leaves it.
- **BREAKING** The quick-search popover (matches from all boards) is removed. Searching all boards moves to an icon in the field and to the no-match message, both opening the existing search page.
- On a phone the sort button returns to the header; the sort and pin choices leave the search panel.
- The words found are highlighted on the board's cards, in titles, descriptions and subtasks.
- On a wide screen each filter is a button with its own popup of choices. The search bar and filters lie straight, unrotated, in the app's paper style.
- **BREAKING** The separate search page goes: every board's search is the board's page with a scope button in the field switching between this board and every board in place, the header staying as it is. Its address stays `/search?q=…`, now served by the board's page, with a back button to the board it came from. The filters are the same for both.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-ordering`: dropping across the pinned line always pins or unpins; the default block and the pin button are removed.
- `search`: the quick search becomes a board search in the header; the search page is reached from it to search every board.
- `board-filters`: the filters move from the search panel to the header beside the search field, and the search text combines with them.

## Impact

- `src/app/(app)/board-list.tsx`: header layout, no `PinMode`, `dropPins` always on.
- `src/app/_components/search-box.tsx`: rewritten from popover to header bar.
- `src/app/_components/sort-menu.tsx`: `PinMode`, `PinChoices`, `useDropPins`, `ViewOptions` removed.
- `src/app/_components/bricks.tsx`: the "blocked" drag branch removed.
- `src/app/_components/filters.tsx`, `src/lib/todos/filters.ts`: text joins the selection and the facts.
- `src/app/_components/todo-row.tsx`: marks the matching subtask.
- `src/app/_components/search-page.tsx` (every board's matches in the board), `search-handoff.ts`, `search-actions.ts`; `next.config.ts` rewrites `/search` to the board. Removed: `@list/search`, `search/page.tsx`, `search-view.tsx`, the search skeleton.
- `/api/form-saves/boards/drop-pins`, `board-mutations.ts` pin-mode save, the `drop_pins` column: no longer used.
- Messages in en, es, ar: new strings for the bar; pin-mode strings removed.
- e2e and unit tests for pin mode, quick search and the phone search panel.
