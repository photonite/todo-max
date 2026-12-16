# Proposal

## Why

The core of todo-max is handing a single todo to another person and following it until it's finished. Users can already sign in and keep private todos; this change adds the second person.

## What Changes

- Let a todo's owner share that one todo, choosing a mode per share:
  - **Link**: anyone with the link can accept after signing in. Before signing in, the link shows the todo's title and the sender's name; after signing in it also shows the description and due date.
  - **Invite**: only a user whose verified Google email matches the invited address can accept. Nothing about the todo is shown until that account is signed in. On a mismatch, show the invited address masked and offer to switch account.
- The owner copies the link and sends it however they like. This change sends no email.
- The recipient must authenticate with Google to accept. There is no guest access.
- The first person to accept locks the todo to them; a todo is shared with one person.
- A signed-in person can reject instead. Rejecting an invite shows as declined to the owner; rejecting a link declines it for that person only.
- The recipient can change the status and edit the description. Title, due date, deletion and sharing stay with the owner.
- Every description change is kept in a history showing who changed it and when, visible to the owner and the recipient.
- Progress moves through `open` -> `accepted` -> `in progress` -> `done`. Both the owner and the recipient can reopen a done todo, which returns it to `accepted` until the recipient starts it again.
- Both people see changes to a shared todo live.
- The owner can revoke a share at any time, which invalidates the link and removes the recipient's access.

Out of scope: comments on todos (planned as a future change), notifications and any email (`add-completion-notifications`), restoring an old description from history, shared lists, teams, co-editing, presence.

## Capabilities

### New Capabilities

- `todo-sharing`: share modes, preview, acceptance, recipient permissions, shared progress, description history, live updates, and revocation.

### Modified Capabilities

- `todos`: new statuses, access for an accepted recipient, description edits by the recipient, and shared todos in the recipient's list.
- `user-auth`: a narrow signed-out exception for link previews, and returning to the share link after signing in.

## Impact

- Database: new shares, profiles and description-history tables; revised row-level security on todos; database functions for recipient actions.
- App: a public share page, share controls on todos, history view, changes to the OAuth callback.
- Adds Supabase Realtime subscriptions. No new external services.
