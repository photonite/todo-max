# Tasks

## 1. Shared Dirty-Card Overlay & Syncing Cue

- [x] 1.1 Extend `PendingNotesProvider` (`src/app/_components/pending-notes.tsx`) to track per-operation dirty patches for existing cards (`title`, `description`, `due_date`, `color`, `paper`, `frame`, `size`, `kind`, `pinned`), exposing merged card overrides, `isDirty`, `patch`, `landDirty`, and `dropDirty`, and add unit tests in `src/app/_components/pending-notes.test.tsx` verifying multi-field merging, partial failure reversion, refresh landing, and account-change cleanup (`npx vitest run src/app/_components/pending-notes.test.tsx`).
- [x] 1.2 Replace the opacity fade on `.saving-tile` in `src/app/globals.css` with a crisp card + subtle syncing cue indicator (respecting `prefers-reduced-motion`) and apply it to `PendingNoteTiles` (`data-testid="note-saving"`) so newly created cards render at full opacity with the syncing cue (`npx tsc --noEmit`).

## 2. Wire Board Cards & Open Note Screen

- [x] 2.1 Wire `TodoScreen` (`src/app/_components/todo-screen.tsx`) and `TodoForm` (`src/app/_components/todo-form.tsx`) to publish edit, style, pin, and kind mutations into the shared dirty-card overlay and read from it so closing or reopening a dirty card always shows the latest pending state without flashing old values (`npx tsc --noEmit && npm test`).
- [x] 2.2 Wire `TodoNote` (`src/app/_components/todo-row.tsx`) to merge the shared dirty-card overlay into the displayed card and `seedOf` data, and display the syncing cue (`data-dirty="true"`) while the card is dirty (`npx tsc --noEmit && npm test`).

## 3. Remove Content Dimming on Fetch

- [x] 3.1 Remove `data-dim-on-fetch` from `src/app/_components/bricks.tsx`, `src/app/_components/timeline.tsx`, and `src/app/globals.css`, keeping `load-chip` and `html[data-fetching]` intact (`npm run lint && npx tsc --noEmit`).
- [x] 3.2 Update E2E tests in `e2e/non-blocking-saves.spec.ts` and `e2e/loading-indicator.spec.ts` to verify editing a card title and closing immediately shows the updated dirty card on the board at full opacity without dimming the board, and clears the dirty cue once saved (`npx playwright test e2e/non-blocking-saves.spec.ts e2e/loading-indicator.spec.ts`).

## 4. Verification

- [x] 4.1 Run `npm run lint`, `npx tsc --noEmit`, `npm test`, and `openspec validate optimistic-dirty-cards` and confirm all pass with zero errors.

## Workflow follow-up

- Sync and archive `optimistic-dirty-cards` after implementation and review are complete.
