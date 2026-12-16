# Proposal

## Why

The core of todo-max is handing a single todo to another person and following it until it's finished. This builds on the users and todos introduced by `add-todos`.

## What Changes

- Let a todo's owner share that one todo, choosing a mode per share:
  - **Link**: anyone with the link can accept after signing in.
  - **Invite**: only a user whose verified Google email matches the invited address can accept. On a mismatch, show which address was invited and offer to switch account.
- The recipient must authenticate with Google to accept. There is no guest access.
- The first person to accept locks the todo to them; a todo is shared with one person.
- Progress moves through `open` -> `accepted` -> `in progress` -> `done`, and a done todo can be reopened to `in progress`. No percentages.
- The owner sees progress changes live.
- The owner can revoke a share at any time, which invalidates the link and removes the recipient's access.

Out of scope: notifications (`add-completion-notifications`), shared lists, teams, co-editing, presence.

To settle when this change is fully planned: whether opening a link shows the todo before sign-in, what the recipient may edit besides status, and who may reopen.

## Capabilities

### New Capabilities

- `todo-sharing`: share modes, acceptance, recipient access, shared progress tracking, and revocation.

### Modified Capabilities

- `todos`: adds the `accepted` and `in progress` states and extends access beyond the owner. The base spec is introduced by `add-todos`, which must be archived first.

## Impact

- Depends on `add-todos`.
- Database: new shares data and revised row-level security on todos.
- Adds Supabase Realtime for live progress.
