# Tasks

## 1. Start from current main

- [x] 1.1 Rebase this branch onto main after `batch-card-actions` and `reliable-cheap-tests` are merged. Verify: `git log main..` shows only this change's commits, and `npm run test:e2e:full` is green before any refactor.

## 2. Split board-flags by job

- [x] 2.1 Move `StyleFields`, `BoardStyleControl`, `BoardNameInput` and `PreviewNotes` into `board-style-fields.tsx`, verbatim. Verify: tsc and lint are clean, and board-style-popover passes.
- [x] 2.2 Move `AddBoard`, `AddBoardDialog`, `boardDraft` and the `BoardDraft` type into `add-board.tsx`, and point `operation-status.tsx` at it. Verify: tsc and lint are clean, and board-style-popover passes.
- [x] 2.3 Move `BoardEditor`, `BoardRail` and `PanelTitle` into `board-editor.tsx`. Verify: tsc and lint are clean, and board-style-popover and board-sharing pass.
- [x] 2.4 Move `BoardName`, `BoardPeople` and the `SHOW`/`EDIT`/`SHARE` keys into `board-name.tsx`, and point `(app)/board-list.tsx`, `board-switch-view.tsx` and `login/demo-board.tsx` at it. Verify: tsc and lint are clean, and board-people and board-search pass.
- [x] 2.5 Check what's left in `board-flags.tsx`: `Tile`, `Mini`, `Pencil` and `BoardFlags` (only the tiles use `Mini` and `Pencil`). Verify: the file is about 20K (21.6K), and `npm run test:e2e:full` is green.

## 3. Pull OpenTodo's logic into hooks

- [x] 3.1 Move the note-look group (`styled`, `served`, `latest`, `chooseLook`) into `use-note-look.ts`. Verify: tsc and lint are clean, and note-style-instant passes.
- [x] 3.2 Move the optimistic-card group into `use-optimistic-card.ts`, returning the shown todo and its setters. Verify: tsc and lint are clean, and inline-edit and non-blocking-saves pass.
- [x] 3.3 Move the field-editing group (`commitField`, the description save and conflict state, `typingIn`) into `use-field-editing.ts`. Verify: tsc and lint are clean, and inline-edit passes, including its conflict cases.
- [x] 3.4 Move the card actions (`togglePin`, `startTodo`, `changeKind`, `placeOn`, `changeBoardCard`, `departTodo`, `failNotice`) into `use-card-actions.ts`. The hooks may not change a ref they are given, so the optimistic-card hook numbers each attempt (`begin`, `nextAttempt`) and the description editing hands back `editingDescription`. Verify: tsc and lint are clean, and notes, delete-from-board and unsorted-cards pass.
- [x] 3.5 Pull out JSX sections that are long and take few props, such as the header tools and the departure confirmation, as components (`card-tools.tsx`: `BoardMenu`, `StyleMenu`, `CardDeparture`). Verify: `todo-screen.tsx` is about 20K (22.2K, from 47.7K), and `npm run test:e2e:full` is green.

## 4. Name repeated class strings

- [x] 4.1 Find the class strings that repeat three or more times in `src/app/_components` (a script that counts identical `className` values). Move each into a named constant beside `iconButton` in `buttons.ts`, or a sibling file grouped by kind. Only strings that mean something were named (`toolDivider`, `menuHeading`, `smallCount` in `class-names.ts`; `boxField`, `fieldError` in `form-field-styles.ts`); layout utilities such as `flex flex-col gap-1` stay inline. Verify: tsc and lint are clean, and the built CSS is byte-identical to main's, so every element keeps the same classes and look.

## 5. Split globals.css

- [x] 5.1 Cut `globals.css` into runs of neighbouring rules, by feature (theme, surfaces, board forms, notes, loading, controls, frames, fonts, boards, header, status), each a file in `src/app/styles/`, imported from `globals.css` in the same order. Point the unit tests that read the CSS at the right files. Verify: the built CSS is byte-identical to the one before, unit tests pass, and no style file is over 20K.

## 6. Check the whole

- [x] 6.1 Run the full set once: quick checks, `npm run test:db` and `npm run test:e2e:full`. Verify: all green. List the files over 20K that remain (art and generated code only) in the PR description.
