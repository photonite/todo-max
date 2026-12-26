# Proposal

## Why

Most changes to the app land in two files that have grown too big to change safely. `todo-screen.tsx` is 47K, and almost all of it is one 780-line `OpenTodo` function holding 13 pieces of state, 8 refs and every action on a card. `board-flags.tsx` is 51K, with about 20 components that have nothing to do with each other: board creation, the board editor, the board name heading and the board switcher. Splitting them along the seams they already have makes each future change smaller to read, review and test.

## What Changes

- `OpenTodo`'s logic moves into hooks named for what they own:
  - optimistic card state (edits, pin, status, kind and places shown before the server confirms),
  - the note's look (colour, paper, size, frame),
  - field editing (save, conflict and error per field),
  - card actions (pin, start, change kind, place on board, delete or leave).
  `OpenTodo` keeps the layout and wires the hooks together.
- `board-flags.tsx` is split by job into files:
  - board style fields,
  - adding a board (`AddBoard`, `AddBoardDialog`, `boardDraft`),
  - the board editor,
  - the board name heading (`BoardName`, `BoardPeople`),
  - the switcher (`Tile`, `BoardFlags`).
  The five importers point at the new files.
- `globals.css` (79K) is split by feature into files under `src/app/styles/`, imported from `globals.css` in their current order, so the built CSS stays the same.
- Class strings repeated three or more times become named constants, in the same style as the existing `buttons.ts` (`iconButton`, `smallIconButton`).
- Nothing changes in behaviour, look or text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a refactor: no requirement changes, so this change declares no spec deltas.

## Impact

- `src/app/_components/todo-screen.tsx`, plus new hook files beside it.
- `src/app/_components/board-flags.tsx`, plus new component files, and its importers: `(app)/flags.tsx`, `(app)/board-list.tsx`, `board-switch-view.tsx`, `operation-status.tsx`, `login/demo-board.tsx`.
- `src/app/globals.css`, plus new files in `src/app/styles/`, and the unit tests that read it (`frame.test.tsx`, `notes.test.ts`).
- `buttons.ts`, or a sibling, for the shared class strings.
- Overlap: the `batch-card-actions` branch (not yet merged) also edits `todo-screen.tsx`, `todo-row.tsx` and `board-list.tsx`. This change starts after that branch is merged into main.
- Depends on `reliable-cheap-tests`, so each step can be checked by a fast, trustworthy full run.
