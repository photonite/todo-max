# Proposal

## Why

When a user edits a card (such as changing its title, style, pin, or kind) and closes it back to the board, the local optimistic state inside `TodoScreen` is lost and the board shows stale data while the background refresh dims the entire board (`data-dim-on-fetch`). As part of reliable saves and non-blocking optimistic UI, card updates should appear immediately on the board and stay interactive, distinguishing only the cards that are still syncing instead of dimming the whole board or activity view.

## What Changes

- **Shared dirty-card overlay**: Extend `PendingNotesProvider` (mounted in `RootLayout` above both the board and `TodoScreen`) to hold optimistic overrides for existing cards (`title`, `description`, `due_date`, `color`, `paper`, `frame`, `size`, `kind`, `pinned`) while their save and confirming refresh are in flight.
- **Instant board & reopen consistency**: `TodoNote`, `TodoScreen`, and `seedOf` merge server props with the dirty-card overlay so closing an edited card shows the updated card on the board immediately, and reopening a dirty card before refresh never flashes stale data.
- **Crisp cards with syncing cue**: Render both newly created pending cards (`PendingNoteTiles`) and dirty existing cards at full opacity (crisp, non-faded, fully interactive) with a subtle syncing cue (respecting `prefers-reduced-motion`) instead of fading/breathing the whole tile.
- **Remove content dimming on fetch**: Remove `data-dim-on-fetch` from the board grid (`bricks.tsx`), activity section (`timeline.tsx`), and `globals.css` so background refreshes never fade out existing content. Keep `load-chip` for slow navigations/refreshes.

## Capabilities

### New Capabilities
- *(none — extends existing `form-operations` and `loading-states` capabilities)*

### Modified Capabilities
- `form-operations`: Extend optimistic note updates so edits and card-level actions remain visible on the board (and when reopening the card) as crisp cards with a syncing cue until their save and refresh complete, reverting cleanly on failure; adopt the same crisp card + syncing cue treatment for newly created pending notes.
- `loading-states`: Remove content dimming (`data-dim-on-fetch`) during slow fetches/refreshes in favor of crisp content with card-level syncing cues and the existing `load-chip`.

## Impact

- Client state & UI: `src/app/_components/pending-notes.tsx`, `src/app/_components/todo-row.tsx`, `src/app/_components/todo-screen.tsx`, `src/app/_components/todo-form.tsx`, `src/app/_components/bricks.tsx`, `src/app/_components/timeline.tsx`, `src/app/globals.css`.
- Tests: unit tests for dirty-card overlay lifecycle and E2E updates in `e2e/loading-indicator.spec.ts` and `e2e/non-blocking-saves.spec.ts`.
