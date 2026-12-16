# Design

## Context

- `todo_shares` holds everything about sharing in one row: token hash, mode, invited address, recipient, decline and revoke state. A partial unique index allows one active row per todo.
- Single-recipient lookups (`select ... into` the one active accepted share) appear in `private.guard_todo`, the status and delete notification triggers, and `private.is_connected`.
- `claim_due_emails` drops an email when *any* newer notification exists for the same todo and addressee. That is only correct while one other person can act.
- Clients learn of a revoke over Realtime because the former recipient can still read their revoked share row.
- The local database holds real todos and shares.

## Goals / Non-Goals

**Goals:**
- All authorization stays in the database (RLS and `security definer` functions), as today.
- Migrate existing data in place, with outstanding URLs still working.

**Non-Goals:**
- Caps on members per todo.
- Zero-downtime deployment. Nothing is deployed yet; the migration and the app change together.

## Decisions

### Three tables instead of one
- `todo_members(todo_id, user_id, joined_at, ended_at, end_reason)`, unique on `(todo_id, user_id)`. `end_reason` is `left` or `removed`.
- `todo_invites(id, todo_id, invited_email, token_hash, accepted_by, accepted_at, declined_at, revoked_at)`, at most one pending per `(todo_id, canonical address)`.
- `todo_links(id, todo_id, token_hash, revoked_at)`, at most one active per todo.

Membership, a single-use addressed credential and a multi-use anonymous credential have different lifetimes and different readers. Alternative: relax the unique index on `todo_shares`. Rejected: a reusable link would need many recipients on one row, and invited addresses would sit in rows that members need to read.

### Ending membership is an update, not a delete
Setting `ended_at` keeps the row readable by that user, which preserves the existing Realtime path for learning about lost access (Realtime does not apply RLS to deletes). It also is the block list: `end_reason = 'removed'` refuses a link join. Accepting an email invite clears both columns.

### Who can read what
- `todo_members`: the owner, current members of the same todo, and a user's own row.
- `todo_invites` and `todo_links`: the owner only. Members and visitors go through token functions that return only what the preview allows.
- `profiles`: self, plus anyone with whom the caller is currently involved in at least one todo, including co-members.

Policies on `todo_members` that ask "is the caller a member of this todo?" must go through a `security definer` helper, or they recurse.

### One function per transition
Join by token, reject, remove, leave and replace-link are each a `security definer` function. Join and the last-member check (remove, leave) lock the todo row first, so "last member leaves" and "new member joins" cannot interleave into a todo with members and status `open`. `set_todo_status` and `set_todo_description` take the same `for no key update` lock, replacing today's lock on the share row. It has to be the lock an update takes: with a weaker one, two people ticking at once would deadlock upgrading it.

### Notification fan-out in the existing triggers
`private.notify` stays as is, one row per addressee. Triggers loop over owner plus current members. `notifications.share_id` is no longer the liveness check: an email is live if its addressee is the owner or a current member.

### Staleness is scoped by event family
An email about status is superseded only by a newer *status* notification (`done_*`, `reopened_*`) for the same todo and addressee. Joins, leaves and starts do not cancel it. Invite-declined emails are not superseded by status events.

### Invites are created in one action, emailed individually
The People form submits a list of addresses. The action inserts each invite, then calls the existing claim-and-send path per invite id, so the daily limit and per-invite idempotency need no new mechanism. Results come back per address.

## Risks / Trade-offs

- [RLS mistake exposes a todo, or invited addresses, to the wrong people] → Database tests from the point of view of owner, member, co-member, removed member, left member, pending invitee and outsider, written with the policies and before any UI.
- [A forwarded link lets strangers join] → Inherent to a reusable link. The owner is notified of every join and can remove people and turn the link off.
- [A removed person rejoins with a second Google account] → Not preventable with an anonymous link. Turning the link off is the remedy.
- [Data migration loses or duplicates a share] → Migration asserts row counts per category and aborts on mismatch. Back up first.

## Migration Plan

1. Back up the local database.
2. One migration creates the tables, copies data, swaps functions and policies, asserts counts, then drops `todo_shares`:
   - accepted, not revoked → member
   - revoked after acceptance → member with `end_reason = 'removed'`
   - invite mode, unaccepted, not revoked → pending or declined invite, same token hash
   - accepted invite → accepted invite plus member
   - link mode, unaccepted, not revoked → active link, same token hash
   - accepted link shares → member only; the link stays dead, so a URL that had stopped working does not come back to life
3. Re-point invite-email attempts at the migrated invites and move the remembered-addresses trigger to `todo_invites`.

Rollback is restoring the backup.
