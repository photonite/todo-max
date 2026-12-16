# Proposal

## Why

todo-max is an experiment in collaborative todos: share one todo with another person, track its progress, and get told when it's done. Before anything can be shared, there must be signed-in users who own todos; this change delivers that foundation as a small, usable app.

## What Changes

- Scaffold the web application (Next.js + React, Supabase for Postgres and auth).
- Add sign-in with Google as the only authentication method, plus sign-out.
- Let a signed-in user create, view, edit, and delete their own todos.
- Let a todo have an optional description and an optional due date.
- Let a user mark their todo as done and reopen it.
- Let a user pin and unpin todos. Pins are personal to the user, and pinned todos are listed first.
- Keep each user's todos private to that user.

Out of scope, handled by later changes: sharing, the `accepted` and `in progress` states, live updates (`add-todo-sharing`), and notifications (`add-completion-notifications`). Out of v1 entirely: shared lists, teams, guest access, push notifications, offline use, co-editing, presence.

## Capabilities

### New Capabilities

- `user-auth`: signing in with Google, sessions, signing out, and protection of signed-in pages.
- `todos`: a user's own todos, their details, lifecycle, personal pins, and who can see or change them.

### Modified Capabilities

None.

## Impact

- New codebase; the repository currently has no application code.
- New dependencies: Next.js, React, TypeScript, Supabase client libraries and CLI.
- External setup: a Supabase project and a Google Cloud OAuth client.
