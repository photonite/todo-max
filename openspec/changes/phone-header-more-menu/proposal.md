# Proposal

## Why

On a phone the board header holds the new-note pad, the board name and five tools (search, select, sort, notifications, account). The tools keep their full width, so the name is left with about 100px and a long name wraps into two cramped lines. The name is how people know where they are and how they reach their other boards, so it needs the room. On a shared board the row of people tags adds about 60px more above the first note, and more when it wraps.

## What Changes

- On a phone, the header row becomes: new-note pad, board name, search, a "more" button, and the account avatar. The name grows to about 180px.
- The "more" button opens a menu, a bottom sheet on a phone like the other header menus, with the rows Select notes, Sort (showing the current sort) and Notifications (showing the unread count), plus People on a shared board. Each row is a glyph with a label.
- The "more" button carries a dot while there are unread notifications. The search button keeps its filter mark.
- Choosing Select notes starts select mode and closes the menu. Choosing Sort shows the sort choices in place of the menu. Choosing Notifications opens the notification list.
- On a phone, a shared board no longer shows its row of people tags above the notes. The "more" menu gains a People row (a few photos and the count) that opens the board panel's sharing tab, and the board name carries a small shared mark. Each note still shows its own people.
- On a touch screen, holding a note still starts select mode with that note selected. Holding and moving a note still drags it, as today.
- Unselecting the last selected card ends select mode, on every screen, as the toggle would.
- A wide screen keeps today's header: every tool stays in the row.
- The stale `boards` scenario that says the phone header has no sort button, and that sort lives in the search panel, is replaced.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `boards`: the phone header's layout changes (name, search, "more" menu, account), the people on a shared board move into the "more" menu on a phone, and the stale sort-on-a-phone scenario is replaced.
- `card-selection`: select mode can also start from a long press on a note on a touch screen, on a phone its toggle lives in the "more" menu, and unselecting the last card ends select mode.

## Impact

- Header markup in `src/app/(app)/board-list.tsx`, and the phone styles that hide or show its tools.
- `src/components/board/sort-menu.tsx`, `src/components/board/board-selection.tsx` and `src/components/account/notifications-bell.tsx` need a form that can sit inside the "more" menu, or be opened from it.
- `BoardPeople` in `src/components/board/board-name.tsx` is hidden on a phone, and the board name gains a shared mark.
- Touch handling on notes in `src/components/board/bricks.tsx`, where a 350ms hold starts a drag today.
- Strings for the "more" button and the menu rows in every supported language.
- Browser tests for the phone header, for selection (`e2e/batch-card-actions.spec.ts`) and for the board's people (`e2e/board-people.spec.ts`).
- No data, API or server change.
