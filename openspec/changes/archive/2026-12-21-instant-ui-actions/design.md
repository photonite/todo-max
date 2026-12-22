# Design

- Extract `markAllNotificationsReadMutation` and `markCommentsReadMutation` into `account-preference-mutations.ts` and expose them via `/api/form-saves/notifications/read-all` and `/api/form-saves/todos/[id]/comments/read`.
- Use optimistic draft state keyed by field/person in `TodoScreen` and `PeopleList`, synced against server props on change and reverted only if the latest choice fails.
- Replace the `busy` lock in `CompletionProvider` with a per-todo sequence counter (`seq`), `latestDir`, and `DEBOUNCE_MS = 400` (`Math.max(delay, DEBOUNCE_MS)`). Canceling a pending timer when toggling back to the server's current state avoids any request or activity row.
- Drop the dead `action` prop and `useActionState` from `TodoForm` since all callers use `tracked`.
