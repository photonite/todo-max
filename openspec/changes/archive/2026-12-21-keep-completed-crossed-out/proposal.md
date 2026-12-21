# Proposal

## Why

On staging and production, where the database refresh after saving is slower, ticking a todo faded and checked it and then snapped it back to unchecked as soon as the save request returned, before the board refresh removed it.

## What Changes

- Keep a completed todo in `crossing` after its `"done"` save succeeds until the quiet `router.refresh()` transition commits the updated board.
- Add an optional `refresh = true` flag to `useBackgroundSave` so `CompletionProvider` runs the single refresh inside `useTransition`.
- Release `id` immediately on failure, account change, or clicking **Undo**.

## Capabilities

### Modified Capabilities
- `todos`: a ticked todo stays checked and faded until the refreshed board commits.

## Impact

- `src/app/_components/completion.tsx`, `src/app/_components/use-background-save.ts`, `src/app/_components/completion.test.tsx`.
- `openspec/specs/todos/spec.md`.
