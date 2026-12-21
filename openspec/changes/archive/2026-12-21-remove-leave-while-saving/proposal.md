# Proposal

## Why

Saves already run in the background and remain visible in the save chip with recovery/retry if anything fails. Asking "Leave while saving?" added an unnecessary interruption when closing a form that had no unsaved changes.

## What Changes

- Remove the "Leave while saving?" confirmation from `app-frame.tsx`, `board-flags.tsx` (`AddBoardDialog` and `manageExit`), `new-todo.tsx`, `edit-note-recovery.tsx`, `todo-form.tsx`, `todo-composer-recovery.tsx`, `board-invitation-recovery.tsx`, and `attachment-recovery.tsx`.
- Keep the pink sticky-note "Leave without saving?" confirmation for unsaved drafts (`app-frame.tsx`, `board-flags.tsx`) and the sign-out/account-switch warning (`account-transition-form.tsx`).
- Remove the 6 unused `formOperations` message keys (`leaveTitle`, `leaveBody`, `leaveMixedBody`, `leaveDiscard`, `leave`, `stay`) from `messages/{en,es,ar}.json`.

## Capabilities

### Modified Capabilities
- `form-operations`: closing a form with only a pending save proceeds immediately without asking; confirmation applies only to unsaved drafts.
- `todos`: leaving a todo during a submitted save closes without asking while the save continues.

## Impact

- 8 components in `src/app/_components/`, `messages/{en,es,ar}.json`.
- `openspec/specs/form-operations/spec.md` and `openspec/specs/todos/spec.md`.
- Note: `e2e/board-style-popover.spec.ts` still contains 18 `"Leave while saving?"` assertions to update when local Supabase E2E is run.
