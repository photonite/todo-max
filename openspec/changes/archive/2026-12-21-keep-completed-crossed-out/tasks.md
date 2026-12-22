## 1. Fix slow-refresh flicker

- [x] 1.1 Add optional `refresh = true` flag to `useBackgroundSave`
- [x] 1.2 Keep completed ids in `crossing` via `landedIds` + `useTransition` refresh until the board commits, clearing immediately on failure, account change, or Undo
- [x] 1.3 Add unit tests in `src/app/_components/completion.test.tsx`

## 2. Specs and checks

- [x] 2.1 Sync `openspec/specs/todos/spec.md`
- [x] 2.2 Run `vitest`, `eslint`, `tsc --noEmit`, and `openspec validate --specs`
