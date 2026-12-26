# Design

## Context

See proposal.md for the why and the folder list. How things stand now:

- All 664 imports between files in `_components` are plain `./x`. Twelve files outside the folder use `../_components/x` or `@/app/_components/x`.
- If the files were grouped as in the proposal, most imports that cross a folder would go into `ui/` (card 62, board 35, account 20, sharing 16) or `saving/` (card 30, board 15). The features import each other only a little, 1 to 8 times per pair.
- Next treats `_components` as a private folder. The docs (`app/getting-started/project-structure.md`, "Private folders") say this takes "the folder and all its subfolders" out of routing, so new subfolders are safe.
- The tests point `vi.mock` at the module under a relative path (`vi.mock("./operation-provider", …)`) 20 times, plus once at `../(app)/board-sharing-actions`. tsc doesn't check these paths.
- `frame.test.tsx` reads `src/app/styles` and `messages/` with paths from the repo root, so moving it doesn't break those reads.

## Goals / Non-Goals

**Goals:**
- Each file lands in exactly one folder, and every test still covers what it did before.
- `git log --follow` keeps each file's history.

**Non-Goals:**
- No renames, no splitting or merging files, no new barrel `index.ts` files.
- No changes to `src/lib`, to `art/` and `glyph/`, or to route folders.
- No rule enforcing which folder may import which. The counts show the natural direction already: features use `ui/` and `saving/`.

## Decisions

- **Imports between folders use the `@/` alias.**
  - The alternative is relative `../ui/x`, which ties every import to how deep the file sits. With the alias, a later move only changes the import of the file that moved.
  - Inside a folder, imports stay `./x`, so files that move together keep their imports unchanged.
- **The folder lives at `src/components`, not `src/app/_components`.**
  - Next accepts either: its docs list keeping code outside `app`, in top-level folders inside `app`, or split by route ("Organizing your project").
  - Outside `app` matches `src/lib`, and leaves `app` for routes only. The underscore is then not needed, since nothing outside `app` is routed.
  - Relative imports that left the folder (`../../../lib/x`) change depth with the move, so they become `@/lib/x`.
- **`app-frame.tsx` stays at the top level.** It imports todo-shell, board-switch, completion, board-deletion and close-todo. In `ui/` it would be a shared piece that depends on every feature.
- **`skeleton.tsx` goes in `card/`.** It draws the card's loading look from subtasks, attachments and due-date.
- **Recovery files go with their feature, not in `saving/`.**
  - Each one wraps its feature's save hook: `attachment-recovery` uses `use-attachment-save`, `todo-composer-recovery` uses `use-todo-composer-save`, and `edit-note-recovery` uses `todo-form`.
  - `saving/` keeps only the machinery every feature shares.
- **`transfer/` holds the export and import panels.** They mirror `src/lib/export` and `src/lib/import` and are the biggest account-menu panels. `account/` keeps the settings.
- **One folder per commit, `ui/` first, then `saving/`.**
  - The features come after, since they depend on those two.
  - Each commit moves the files with `git mv`, then fixes imports, and makes no other edits, so git sees renames and the diffs stay readable.
  - A small script does the moves, in the same spirit as the line-range splitter used for `split-big-components`. It rewrites the specifiers that point at moved files: `./x` across folders becomes `@/app/_components/<folder>/x`, and `../_components/x` becomes `@/app/_components/<folder>/x`.
  - It applies the same rewrite to the `vi.mock(...)` and `import(...)` paths.

## Risks / Trade-offs

- [A `vi.mock` path left pointing at the old place mocks nothing, and the test may still pass for the wrong reason] → The script rewrites `vi.mock` arguments with the same table as imports. After each commit, grep the tests for `vi.mock("./` and check that each target exists next to the test.
- [A missed import] → `npx tsc --noEmit` and lint after each folder; the build after the last one.
- [Branches started before the moves conflict on every moved file] → Land the change in one PR soon after it's opened. Git's rename detection lets a later rebase carry most edits across.
- [A file sits in the wrong folder] → Moving it later is one `git mv` plus the importers, made cheap by the `@/` alias.

## Migration Plan

There is nothing to deploy or migrate: the built output is the same code at new paths. To roll back, revert the PR.
