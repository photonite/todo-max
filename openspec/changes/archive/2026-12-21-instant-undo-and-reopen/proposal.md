# Proposal

## Why

On slower connections, the Undo toast waited for the completion save to return before appearing, and unchecking a finished todo left its checkbox checked until the server save and board refresh finished.

## What Changes

- Show the Undo toast immediately when a todo is marked done; handle Undo whether the save is still in its send delay (cancel timer), in flight (queue `sendUndoComplete` once the save succeeds), or already confirmed.
- Track optimistic `reopening` state alongside `crossing` in `CompletionProvider`, keeping checkboxes unchecked until the quiet `router.refresh()` transition commits (and reverting immediately on failure).
- Update all 4 checkbox sites (`todo-row.tsx` card + subtask list, `subtasks.tsx`, `todo-screen.tsx`) to reflect `reopening`.

## Capabilities

### Modified Capabilities
- `todos`: Undo appears immediately before save confirmation; reopening a done todo unchecks its checkbox immediately and holds until refresh commits.

## Impact

- `src/app/_components/completion.tsx`, `completion.test.tsx`, `todo-row.tsx`, `subtasks.tsx`, `todo-screen.tsx`.
- `openspec/specs/todos/spec.md`.
