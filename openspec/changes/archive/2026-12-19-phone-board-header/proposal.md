# Proposal

## Why

On a phone the open board's name is hidden from the header and lives on a small tab at the bottom of the screen, where it sits over the footer. The boards come from an edge strip that shows names only and hides itself after a few seconds, so a person cannot see each board's preview as on a wide screen.

## What Changes

- On a phone, the logo and the new-note pad are one button: the logo's note stack, with a plus sign where its smile is, which turns into the smile while the new note is open. That leaves room in the first row of the header for the board's name, with its tape colour, cut with an ellipsis when it is long. The sort and pin choices move into the search panel there, so the header has that button, the name, search, notifications and the account. On wide screens the logo and "Papelito" are a link to the default board.
- Touching the name opens the same panel as on a wide screen: each board as a small cork board with its notes pinned on and its people, two to a row, scrolling when there are many.
- The panel stays open until a board is chosen, the person touches outside it, or presses Escape. It no longer hides on a timer.
- The bottom strip, the bottom tab for the name and the edge hint tab are removed.
- Board names can include emoji: the forms for naming and renaming a board have the emoji picker, and the 40-character limit counts as the database does.
- The pencil beside a board has a larger touch target, and boards can be put in order by long press.

## Capabilities

### New Capabilities

### Modified Capabilities
- `boards`: where the name is shown on a phone, and how the boards come out there.

## Impact

- `src/app/_components/board-flags.tsx` and the board header in `board-list.tsx` and `skeleton.tsx`.
- The phone rules for `.board-flags`, `.board-title-wrap` and `.flag-hint` in `globals.css`.
- No data and no migrations.
