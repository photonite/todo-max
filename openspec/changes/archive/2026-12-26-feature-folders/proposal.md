# Proposal

## Why

`src/app/_components` is one flat folder of 98 source files and 20 tests. Finding everything that belongs to a feature (a card, sharing, search) means scanning file names, and nothing shows which files are shared building blocks and which belong to one feature. `src/lib` is already grouped by feature, so `_components` is the odd one out. No code branch is in flight right now (`atomic-import` merged as #24; `card-links` holds only a plan), so the moves won't conflict with other work.

## What Changes

- The flat files move into folders by feature:
  - `ui/`: shared building blocks (buttons, sheet, picker, tooltips, checkbox, icon, rich, avatar, confirm-note, class names, field styles, glyphs, wordmark, footer, scroll-top, seed).
  - `saving/`: the shared save machinery (operation provider and status, background save, tracked action, unsaved, fresh-wait, fetch activity, live refresh).
  - `board/`: boards, the switcher, filters and sort, plus board invitation recovery.
  - `card/`: the open card and its hooks, rows, forms, subtasks, timeline, attachments, dates, look, frame, the card skeleton, plus the card's recovery files.
  - `sharing/`: the sharing panel, people, the email combobox, the board sharing hooks, the joined toast.
  - `search/`: board search and the search page.
  - `account/`: account menu, language and theme switches, locale sync, intl provider, html lang, notifications bell, account transition form.
  - `transfer/`: the export and import panels.
  - `art/` and `glyph/` stay as they are; `app-frame.tsx` stays at the top, because it wires the whole app together.
- The whole folder then moves out of the routes, from `src/app/_components` to `src/components`, beside `src/lib`.
- Imports between folders use `@/components/<folder>/<file>`. Imports inside a folder keep `./`.
- Tests move with the file they test.
- Nothing changes in behaviour, look or text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a refactor: no requirement changes, so this change declares no spec deltas.

## Impact

- Every file in `src/app/_components` moves to `src/components`; all but `app-frame.tsx`, `art/` and `glyph/` also move into a feature folder.
- `scripts/import-art.mjs`, which writes into `art/`, `glyph/` and `ui/icon.tsx` by path.
- The 12 files outside the folder that import from it: `layout.tsx`, `(app)/layout.tsx`, `(app)/flags.tsx`, `(app)/board-list.tsx`, `(app)/t/[id]/page.tsx`, `privacy/page.tsx`, `s/[token]/page.tsx`, `s/[token]/respond.tsx`, `board-invite/[token]/page.tsx`, `login/demo-board.tsx`, `login/page.tsx`, `login/intro.tsx`.
- Every branch started before the moves will conflict on each moved file, so open branches should merge first or rebase after.
