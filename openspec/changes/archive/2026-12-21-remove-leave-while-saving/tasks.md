## 1. Remove "Leave while saving?" confirmations

- [x] 1.1 Remove pending-save leave dialogs from `app-frame.tsx`, `board-flags.tsx`, `new-todo.tsx`, `edit-note-recovery.tsx`, `todo-form.tsx`, `todo-composer-recovery.tsx`, `board-invitation-recovery.tsx`, and `attachment-recovery.tsx`
- [x] 1.2 Keep "Leave without saving?" for unsaved drafts and the account-switch/sign-out confirmation
- [x] 1.3 Remove unused `formOperations` leave/stay keys from `messages/{en,es,ar}.json`

## 2. Specs and checks

- [x] 2.1 Sync `openspec/specs/form-operations/spec.md` and `openspec/specs/todos/spec.md`
- [x] 2.2 Run `npm test`, `npm run lint`, `npx tsc --noEmit`, and `openspec validate --specs`
