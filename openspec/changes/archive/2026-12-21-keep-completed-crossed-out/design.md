# Design

- Track `savingIds` and `landedIds` separately in `CompletionProvider`, mirroring `pending-notes.tsx`.
- On `"done"` success, move `id` to `landedIds` and start `router.refresh()` inside `useTransition`; clear `landedIds` once `refreshing` becomes `false`.
- On failure, `account-changed`, or `undo`, remove `id` immediately.
