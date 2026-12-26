# Design

## Context

See proposal.md for why. What shapes the approach:

- The board page (`src/app/(app)/board-list.tsx`) is a server component. It already loads every todo the viewer can see on the board, subtasks included, with title and description, and hands each note's `Facts` to the client `Filters`.
- Filters hide notes by injecting one `<style>` rule over `[data-testid=todo][data-id=…]` (`filters.tsx`). The selection lives in a module store over `sessionStorage`, read with `useSyncExternalStore`. `useFiltering()` turns dragging off in `Bricks`.
- `src/lib/todos/search.ts` already has the fold (case, accents, Arabic variants), `words()` and `searchCards()`, used by the search page.
- `SearchBox` is rendered only by `board-list.tsx`. The search page has its own field.
- Pin mode is `board_preferences.drop_pins` (`'block' | 'pin'`, default `'block'`), saved through `/api/form-saves/boards/drop-pins` and read into `Bricks` as `dropPins`.
- Mockups: https://claude.ai/artifact/8XkAWxnrFHSVoyZX8kFWWz (desktop and phone).

## Goals / Non-Goals

**Goals:**
- Narrowing is client-side and immediate: no request per keystroke.
- Board search reuses the filters' hide mechanism and search's matching rules, so a note hides the same way and matches the same way in both places.

**Non-Goals:**
- Dropping the `drop_pins` column (left for a later migration).

## Decisions

### 1. Matching runs in the browser on text the board already loads

`board-list.tsx` builds, per note on the board, the searchable cards: the note itself and each subtask under it at any depth, every one with its title and its description cut to 2,000 characters (the same cut as `search-data.ts`). Notes and subtasks are matched by one rule, as on the search page. They go to the client next to `facts`, as `SearchCard`-like records. The client calls the same `searchCards` (or a slim `matchesWords` beside it in `search.ts`, sharing `fold`/`words`) and derives: the set of note ids that match (the note or any of its subtasks hit), and for each note the subtask ids that hit.

*Alternative:* call `loadSearchCorpus` as the popover does today. Rejected: it loads every board, so it costs more than the board already has and lags the first keystroke.

*Cost:* descriptions now travel with the board page. Notes' are already sent in each note's seed (`data-seed`); the extra weight is the subtasks' titles and descriptions, at most 2,000 characters each. Acceptable; revisit if a board's payload grows noticeably.

### 2. Search text is its own store, keyed by board

A second small store, in `board-search.tsx` beside the filter selection's in `filters.tsx` (same `sessionStorage` + listeners pattern), key `todo-max:search`, value `{ board, text }`. A reader on another board sees no text. It is separate from `Selection` because filters carry across boards and the text does not, and "clear filters" must leave the text. Opening the search page ends it (`endBoardSearch`), and the bar's open state remembers which end it was opened at, so the way back finds the bar closed even when the board was kept in the background.

`useFiltering()` stays "any filter is on" (it drives the search button's mark). A new `useNarrowed()` (filters or text) is what `Bricks` uses to turn dragging off.

The hide rule in `Filters` gains the text: a note is shown when `matches(facts, selection, { searching })` and, with text, it is in the matching set. `matches` gets the "done shows while searching" rule: with text, the default-hide of done is skipped; an explicit status selection still applies.

### 3. Marking the subtask: CSS for listed ones, a small client line for the rest

- Listed subtask: `Filters` already injects a `<style>`. It adds a rule for each hit subtask's row on the note (`[data-testid=note-subtasks] [data-id=…]`), giving it the mark. The subtask rows need a `data-id`.
- Not listed (small note, or past the first four): `TodoNote` renders a tiny client component `<SearchLine noteId>` that reads the same store and, when its note matched only through a subtask that is not drawn, shows "↳ subtask title". It renders nothing when there is no text, so the board is unchanged at rest.

*Alternative:* re-render every `TodoNote` with match props. Rejected: notes are heavy and server-rendered; the CSS route keeps typing cheap.

### 4. The header bar is one client component with two looks

`SearchBox` becomes the header bar: closed, it is the search button; open, it renders the field, the clear button, the all-boards link and the `filters` slot. `board-list.tsx` marks the new-note button, the board name and the sort button with `data-searching-hide`, and the bell and account with `data-searching-hide-phone`. While the bar is open it carries `data-search-open`, and CSS (`[data-board-bar]:has([data-search-open])`) hides the marked parts, so the server-rendered header stays where it is. On a phone the bar shows a back button, and the filters use the existing `filters-phone` popover. The filters stay mounted while the bar is closed, since they inject the rule that hides notes.

Open state = "store has text for this board" OR "opened and not yet blurred empty". So a reload with text opens the bar with no extra state.

Ctrl/Cmd+K keeps the existing handler, now opening and focusing the field; Escape clears and closes. Enter does nothing.

The all-boards link is `/search?q=…&scope=all&from=<board>`, the address the popover already built. `NoMatch` gets a second action to the same address when text is typed.

### 5. Pin by dropping always on

`Bricks` drops the `dropPins` prop and its `blocked` branches: the drop kinds are pin, unpin and leave. `PinMode`, `PinChoices`, `useDropPins` and `ViewOptions` leave `sort-menu.tsx`; `SortMenu` loses `dropPins`. `board-list.tsx` stops reading `drop_pins`. The `drop-pins` form-save route, its mutation in `board-mutations.ts` and its e2e coverage are removed. The column is left in place and unread.

### 6. Highlighting with the CSS Custom Highlight API

While text is typed, `BoardSearchProvider` walks the text nodes of each note's title, description, subtask links and search line, finds the words with `matchRanges` (the search's fold, mapped back to the original text) and registers the ranges as the `board-search` highlight, styled by `::highlight(board-search)`. A `MutationObserver` redoes it on the next frame when notes change. No note re-renders, as in decision 3. Browsers without `CSS.highlights` simply show no marks.

### 7. Every board is the board's page with every board on

The separate search page remounted the header on every switch and could show a field out of step with its address. So every board's search is the board's own page: `next.config.ts` rewrites `/search?from=<board>` to that board (`/` without one), and the address stays `/search?q=…&scope=all&from=…`. The scope button switches with `router.push` and `router.back` (or `replace` when nothing was pushed): the server draws the same tree for both addresses, so React keeps the header mounted and only `EverywhereSwap` changes, hiding the board's notes (still mounted) and drawing every board's matches from `loadAllBoards` (a server action, read 600 ms into typing, so turning on waits only if it has not finished). A live refresh or a reload fetches the same rewritten page, so the address and the view stay. The words stay in the board's store; while every board is on they are mirrored into `q`, and a `q` in the address fills an empty store. The filters are the same store, with their choices and counts from every board's matches while on. With `from` in the address, the bar starts with a back button that switches back to that board.

*Alternatives tried:* `router.prefetch` of the search page (still loaded on click, as it reads cookies); drawing the search page ahead from read data (smooth, but the header still remounted); `history.pushState` of the board's own address (worked, but the address was not the search page's) and of `/search` (after a back step, Next's router ignored the pushed address, leaving the view on the board).

## Risks / Trade-offs

- [The injected style grows with every hit on big boards] → it is one rule per hidden note today already; marks add one per hit subtask. Fine at board sizes.
- [Header layout differs between server name/sort and client bar] → hiding with one attribute and CSS avoids moving server markup; check the first paint with saved text does not flash the name before the bar.
- [Users who chose "block" lose it] → accepted in the proposal; the drop banner and Undo make an unintended pin easy to reverse.
- [Cmd+K under an open note] → keep today's `inert` check.
- [Reading every board ahead costs a request per search session] → only after 600 ms of typing, once, and forgotten when the bar closes.
- [Every board's matches are not live] → read once per search; a card changed elsewhere shows on the next search. The board's own notes stay live.

## Migration Plan

No data migration. Ship as one change. Rollback is reverting the commit; `drop_pins` values are still stored, so the old pin button works again on rollback.
