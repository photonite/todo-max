# Proposal

## Why

Several remaining in-app actions still called blocking server actions (`removeSuggestion`, `markAllNotificationsRead`, `markCommentsRead`), and interactive UI controls (note pin/start/kind/board moves, assignment checkboxes, completion checkboxes) still disabled or waited for server round-trips before updating. Rapidly toggling a todo's checkbox also sent unnecessary requests and created noisy activity rows.

## What Changes

- Convert `removeSuggestion`, `markAllNotificationsRead`, and `markCommentsRead` to non-blocking tracked/background saves with shared mutations and `/api/form-saves/` routes, plus optimistic suggestion hiding and unread badge clearing.
- Make `TodoScreen` actions (pin, start, kind, personal board move, shared board add/remove) and `PeopleList` assignment checkboxes optimistic and continuously interactive, reverting cleanly on failure.
- Allow continuous check/uncheck of todos and subtasks without waiting (`disabled` removed, per-todo sequence counter), with a `400ms` debounce (`600ms` on board completion) so quick round-trip toggles send no request and create no activity.
- Remove dead server-action leftovers (`TodoForm`'s unused `action` prop / `useActionState`, and unused imports in `bricks.tsx`, `new-todo.tsx`, `edit-note-recovery.tsx`, `todo-screen.tsx`).

## Capabilities

### Modified Capabilities
- `form-operations`: note, assignment, suggestion, and notification actions update optimistically and stay continuously interactive while saving in the background.
- `todos`: checking and unchecking a todo is continuously toggleable without waiting and debounces rapid round-trip toggles so no request or activity entry is sent.

## Impact

- `src/lib/todos/account-preference-mutations.ts`, `src/app/actions.ts`, `src/app/api/form-saves/{notifications/read-all,todos/[id]/comments/read}/route.ts`.
- `src/app/_components/{assign,bricks,completion,edit-note-recovery,email-combobox,new-todo,notifications-bell,subtasks,timeline,todo-form,todo-row,todo-screen}.tsx`, `completion.test.tsx`.
- `openspec/specs/{form-operations,todos}/spec.md`.
