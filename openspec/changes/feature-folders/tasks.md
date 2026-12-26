# Tasks

## 1. Move script

- [x] 1.1 Write a scratchpad script that takes a folder name and a list of files. It runs `git mv` on each file (and its `.test.*` beside it) into `src/app/_components/<folder>/`, then rewrites every import, `vi.mock(...)` and `import(...)` specifier in `src/` that points at a moved file, using `./x` inside the folder and `@/app/_components/<folder>/x` across folders. Verify: a dry run on `ui/` prints the moves and rewrites without touching files.

## 2. Shared folders

- [x] 2.1 Move `ui/`: buttons, sheet, picker (+ `picker.module.css`), tooltips, checkbox, icon, rich, avatar, confirm-note, class-names, form-field-styles, glyphs, wordmark, footer, scroll-top, seed. Verify: `npx tsc --noEmit` and lint pass, and `git status` shows renames only.
- [x] 2.2 Move `saving/`: operation-provider, operation-status, use-background-save, use-tracked-action, unsaved, fresh-wait, fetch-activity, live-refresh. Verify: tsc and lint pass, and the operation-status and pending-notes unit tests pass.

## 3. Feature folders

- [x] 3.1 Move `board/`: add-board, board-choice, board-deletion, board-editor, board-flags, board-name, board-selection, board-style-fields, board-switch-view, board-switch, bricks, filters, sort-menu, card-choice, surface-images, leave-empty-unsorted, fit-title, board-invitation-recovery. Verify: tsc, lint, and the board unit tests pass.
- [x] 3.2 Move `card/`: todo-screen, use-optimistic-card, use-note-look, use-field-editing, use-card-actions, card-tools, todo-row, todo-form, todo-shell, new-todo, subtasks, timeline, attachments, completion, due-date, date-field, look-panel, frame, assign, close-todo, inline-field, emoji-picker, pending-notes, skeleton, use-attachment-save, use-todo-composer-save, attachment-recovery, comment-edit-recovery, edit-note-recovery, todo-composer-recovery. Verify: tsc, lint, and the card unit tests (completion, frame, pending-notes) pass.
- [x] 3.3 Move `sharing/`: board-sharing-panel, people-panel, person-tag, email-combobox, use-board-invitation, use-board-link, use-board-sharing-action, use-board-sharing-choice, joined-toast. Verify: tsc, lint, and the board-sharing-panel unit test pass.
- [x] 3.4 Move `search/`: board-search, search-box, search-page, search-result, search-handoff. Verify: tsc and lint pass.
- [x] 3.5 Move `account/`: account-menu, account-transition-form, language-switch, theme-switch, locale-sync, intl-provider, html-lang, notifications-bell. Verify: tsc, lint, and the account-transition-form unit test pass.
- [x] 3.6 Move `transfer/`: export-panel, import-panel. Verify: tsc, lint, and the import-panel unit test pass.

## 4. Check

- [x] 4.1 Only `app-frame.tsx`, `art/`, `glyph/` and the eight folders remain at the top of `_components`. Every relative `vi.mock("./…")` in a test points at a file next to it. Verify with `ls` and a grep that checks each `vi.mock` target exists.
- [x] 4.2 Full run before the commit: `npm run test:e2e:full` (lint, vitest, test:db, build, e2e) passes, with no new failures beyond the known flaky list.

## 5. Out of the routes

- [x] 5.1 Move `src/app/_components` to `src/components` with `git mv`, rewrite every specifier into or out of it to `@/...` (`./x` inside a folder), and update the paths in `scripts/import-art.mjs`. Verify: no `_components` left in `src`, `e2e` or `scripts`; tsc, lint and the unit tests pass; every `vi.mock` target exists.
- [x] 5.2 Full run: `npm run test:e2e:full` passes, with no new failures beyond the known flaky list.

## Workflow follow-up

- Commit one folder per commit, push `feature-folders` and open a PR; ask any open branch to merge first or rebase after.
- Archive the change after the PR merges.
