# Design

## Context

See `proposal.md` for motivation. Today:
- `PendingNotesProvider` (`src/app/_components/pending-notes.tsx`) is mounted in `RootLayout` above both the board (`TodoNote` inside `Bricks`) and `TodoScreen`, but it only tracks newly created notes (`PendingNoteTiles`).
- `TodoScreen` keeps optimistic state (`edited`, `styled`, `optimistic`) in local component state, which is destroyed as soon as the user closes `/t/[id]` back to the board.
- `bricks.tsx` and `timeline.tsx` set `data-dim-on-fetch`, causing `html[data-fetching] [data-dim-on-fetch]` in `globals.css` to dim the entire board or activity list to `opacity: 0.55` during slow refreshes.

## Goals / Non-Goals

**Goals:**
- Persist optimistic card updates across `TodoScreen` unmount/remount and board rendering via a single shared overlay in `PendingNotesProvider`.
- Distinguish syncing cards (both newly created and dirty existing cards) with a crisp card + subtle syncing cue, keeping the board and cards fully legible and interactive.
- Remove `data-dim-on-fetch` dimming completely from board and activity views while preserving `load-chip` for slow fetches.

**Non-Goals:**
- Changing server mutation endpoints, database schema, or conflict resolution rules.
- Replacing `CompletionProvider` or `BoardDeletionProvider` (they already manage completion crossing/reopening and undo-delete hiding cleanly).

## Decisions

1. **Extend `PendingNotesProvider` with a `dirty` map rather than adding a new React provider**
   - `PendingNotesProvider` already sits in `RootLayout`, subscribes to `useOperations()`, and coordinates `land()` -> `router.refresh()` -> drop when refresh commits.
   - Each dirty entry tracks `todoId`, the operation id(s) currently active/landed for that card, and a merged partial patch of card-visible fields (`title`, `description`, `due_date`, `color`, `paper`, `frame`, `size`, `kind`, `pinned`).
   - Multiple rapid mutations on the same card (e.g., editing title then changing color before the first finishes) accumulate in the card's patch; each field reverts only if its own latest operation fails, and the card stays marked dirty until all its operations have settled and the confirming refresh has committed.
   - Alternative considered: keeping separate providers per concern (title vs. style vs. pin). Rejected because a single card needs one coherent `data-dirty` cue and one merged `Todo` object for `TodoNote`, `TodoScreen`, and `seedOf`.

2. **Crisp card + subtle syncing cue instead of opacity fade**
   - Remove the opacity fade/pulse from `.saving-tile` and add a shared syncing cue (e.g. a small corner syncing dot/icon styled with `.sync-cue` that pulses gently and becomes static under `prefers-reduced-motion`).
   - Apply the same cue to both `PendingNoteTiles` (`data-testid="note-saving"`) and dirty `TodoNote` cards (`data-dirty="true"`).
   - Alternative considered: dimmed card border/opacity. Rejected because fading makes cards feel disabled or blocked.

3. **Remove `data-dim-on-fetch` completely**
   - Remove `data-dim-on-fetch` from `bricks.tsx`, `timeline.tsx`, and the `html[data-fetching] [data-dim-on-fetch]` rules from `globals.css`.
   - Keep `FetchActivityProvider` setting `html[data-fetching]` and showing `load-chip` after 400ms so explicit slow navigations/refreshes still show the compact hourglass chip without fading content.

## Risks / Trade-offs

- **Multiple concurrent saves on the same card**: If a user edits the title (op A) and toggles pin (op B) while op A is in flight, op A failing must revert only the title/description/due_date patch without wiping op B's pin patch -> Track patches per operation id and derive the merged card overlay from active/landed patches for that `todoId`.
- **Stale dirty entry after account switch**: `OperationOwner` clears all operations on account change -> Filtering active dirty entries against `useOperations()` (same pattern `PendingNotesProvider` already uses for `notes`) guarantees no dirty patch ever leaks across accounts.
- **E2E test update**: `e2e/loading-indicator.spec.ts` asserts `load-chip` and `html[data-fetching]` on slow style refresh; keep `load-chip` and `html[data-fetching]` working while updating any dimming-specific expectation if present.
