## 1. Non-blocking remaining actions

- [x] 1.1 Add `markAllNotificationsReadMutation` and `markCommentsReadMutation` and `/api/form-saves/` routes
- [x] 1.2 Switch `email-combobox.tsx`, `notifications-bell.tsx`, and `timeline.tsx` away from server actions with optimistic UI

## 2. Instant interactive UI actions

- [x] 2.1 Add optimistic updates and failure rollback to `TodoScreen` (pin, start, kind, board moves) and `PeopleList` (assignments)
- [x] 2.2 Remove checkbox lock/disable in `completion.tsx`, `todo-row.tsx`, `subtasks.tsx`, and `todo-screen.tsx` and debounce rapid round-trip toggles so no request/activity is created
- [x] 2.3 Clean up dead server-action code in `bricks.tsx`, `todo-form.tsx`, `new-todo.tsx`, `edit-note-recovery.tsx`, and `todo-screen.tsx`

## 3. Tests and specs

- [x] 3.1 Expand `completion.test.tsx` (6 tests) and run full `npm test`, `npm run lint`, and `npx tsc --noEmit`
- [x] 3.2 Sync `openspec/specs/form-operations/spec.md` and `openspec/specs/todos/spec.md`, validate with `openspec validate --specs`
