# Design

## Context

See proposal.md. The board list loader (`src/app/(app)/board-list.tsx`) already loads, in one pass, every todo the person can see (owned, joined, and cards on shared boards through board access), each card's board placement, the shared boards and the people. Filters work in the browser over that data (`src/lib/todos/filters.ts`) and are held for the browser tab. Parent and child todos are flat rows linked by `parentId`. The app uses `cacheComponents`, so data that depends on the person is read inside Suspense, and each page has a loading state.

## Goals / Non-Goals

**Goals:**
- One matcher used by the quick search and the search page, so they cannot disagree.
- No new database objects and no new data exposed.
- Fast enough to run on every keystroke for a typical account.

**Non-Goals:**
- Searching comments, attachment names, activity or people.
- A server-side or full-text index.
- Ranking beyond a simple, explainable order.

## Decisions

**D1. Search in the browser over what is already loaded.** The matcher is a pure function in `src/lib/todos` taking the loaded todos, boards and a query, returning ordered results. Alternatives: a Postgres full-text query per search (more code, a new RPC and index, permission checks to repeat), or an edge search service (far too much). Browser search has no new permission surface: a person can only match what they can already open. The cost is the initial load, which the board list already pays.

**D2. Normalising text.** Lower-case, Unicode NFKD with combining marks removed (accents), then Arabic folding: strip tatweel and diacritics, alef forms (ا أ إ آ) to ا, ى to ي, ة to ه. Applied to both the query and the searched text. Words are split on whitespace and punctuation; a result needs every query word as a prefix or substring of some word in the title, description or a subtask title. Alternative: fuzzy matching. Rejected for v1: surprising results and harder to explain; prefix and substring is predictable.

**D3. Order.** Title matches first (word-start matches before mid-word), then description-only matches, then subtask matches, each by most recently changed. Within the search page, results are grouped by board and groups ordered by their number of matches, then by the board order the person already uses.

**D4. A subtask is a result of its own, shown under its note.** The loaded data has subtasks as todos with `parentId`; the result carries the top note it belongs to so the row can say "in <note>" and the board can open the right card. Choosing it opens the subtask the way a pinned subtask opens today.

**D5. Where a result leads.** To the board that holds the card, with the card opened. A card owned by the person and placed on several of their boards leads to the board it is on first, or the open board when it is there. A shared card leads through its shared board. This reuses the board-address and card-opening code already used by notifications and activity links; no new routing for cards.

**D6. Two surfaces, one component set.** The quick search is a popover anchored to the header icon (a full-width sheet on a phone), opened by a keyboard shortcut handled once in the app frame. The search page is `/search?q&scope` under the app layout so it has the header, notifications and the person's data. The popover's "see all" navigates to the page with the same query and scope. The result row component is shared.

**D7. Scope.** The default is all cards: no board filter is applied unless the person turns the scope on. `scope` is `all` (also when absent from the address) or a board id. The one-board choice is an icon toggle (tooltip and accessible name, per the icons-over-text rule). On the home page the default board is the "Focus" board, which is a real board, so the one-board scope applies there as well; the spec's "no board open" case covers the search page opened without a board context, where the toggle is hidden. The scope and query live in the address on the search page and in component state in the popover.

**D8. Done cards are included.** The board hides done cards by default, but a person searching for a finished todo wants it, so search always includes them and marks them. The search page filters can narrow to a status.

**D9. Search-page filters are separate from the board's.** They are held in the page's own state, not the board's per-tab filters, so filtering a search never changes the board behind it. They reuse the filter components and `matches` from `filters.ts`.

**D10. Loading and empty states.** The search page has a skeleton matching the loading-states convention. An empty query shows a short hint; no matches says so and, on a one-board scope, offers to widen.

## Risks / Trade-offs

- **Large accounts.** All cards are loaded for the page anyway; matching a few thousand short strings per keystroke is cheap, but the first load grows with the account. Mitigation: debounce the popover, and revisit with an index if the load becomes slow.
- **Stale results on a shared board.** Results reflect the loaded data, updated by the existing live refresh; a card another person just added appears after the refresh, like everywhere else.
- **Arabic folding is a judgement.** Folding ta marbuta to ha and ya to alef maqsura can match words a reader would call different. It errs toward finding more, which is the right side for search; the spec lists exactly what is folded.
- **Ctrl or Cmd K can clash.** It is also a browser or extension shortcut in some places. The app only takes it when focus is not in a text field that already uses it, and the header icon is always there.

## Open Questions

- Should the search page remember the last query for the browser tab, like filters do? Default in this plan: no, the address is the memory.
- Should the quick search also be offered on the sign-in-free invitation pages? Default: no, it is for signed-in people only.
