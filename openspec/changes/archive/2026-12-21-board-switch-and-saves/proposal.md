# Proposal

## Why

Several remaining note and board mutations still went through server actions, which hold other actions and page changes on a slow server. Board switching had state/layout glitches (surface not reverting on failure, modifier-clicks triggering fake switches, rapid switches clearing the wrong target, empty-board skeleton placement, and `BoardPeople` shifting the grid). The loading note could flicker on borderline fetches, the board grid showed two floating placeholder lines during refreshes, and leave confirmations used a plain generic modal instead of the app's paper-note style.

## What Changes

- Convert remaining note and board actions (`start`, `kind`, `moveTodoToBoard`, `addBoardCard`, `removeBoardCard`, `deleteTodo`/`leaveTodo`, `arrangeBoards`, `deleteBoard`/`deleteSharedBoard`) to repeatable, non-blocking tracked saves using shared mutations.
- Replace DOM-mutating board switching with declarative `BoardSurface` crossfades and `BoardBody` placeholders matching the target board's colors, count, and shared `BoardPeople` tags; track switches by target `href`; ignore modifier/non-left clicks; remove leaked `trackNavigation()`.
- Add a `500ms` minimum visible time (`FETCH_MIN_MS`) and smooth fade-in/out on the loading note (`load-chip`), and omit trailing placeholder lines under `.bricks` while keeping them on activity.
- Replace all 10 leave-without-saving / leave-while-saving modals with a shared sticky-note `ConfirmNote` component.

## Capabilities

### Modified Capabilities
- `form-operations`: leave confirmations are drawn as paper sticky notes with hand-drawn buttons; remaining note and board actions run as non-blocking tracked saves.
- `loading-states`: loading note avoids brief flicker on borderline fetches; board switches crossfade declaratively, match target note colors/count, reserve shared `BoardPeople` space, and omit trailing lines under the board grid.

## Impact

- API routes under `src/app/api/form-saves/`, shared mutations in `src/lib/todos/`, client helpers in `src/lib/form-operations/`.
- `app-frame.tsx`, `board-flags.tsx`, `board-switch.ts`, `board-switch-view.tsx`, `board-list.tsx`, `skeleton.tsx`, `fetch-activity.tsx`, `operation-status.tsx`, `todo-screen.tsx`, `confirm-note.tsx`, and the leave-confirm callers.
- `src/app/globals.css`, `messages/{en,es,ar}.json`, and unit tests.
