## 1. Immediate Undo and optimistic reopen

- [x] 1.1 Show the Undo toast immediately on ticking done and handle Undo before send, while in flight, and after confirmation
- [x] 1.2 Track `reopening` state alongside `crossing` in `CompletionProvider` through the quiet `router.refresh()` transition
- [x] 1.3 Update checkboxes in `todo-row.tsx`, `subtasks.tsx`, and `todo-screen.tsx` to use `reopening`

## 2. Tests and specs

- [x] 2.1 Expand `src/app/_components/completion.test.tsx` (5 tests) and run full `npm test`, `eslint`, and `tsc --noEmit`
- [x] 2.2 Sync `openspec/specs/todos/spec.md` and run `openspec validate --specs`
