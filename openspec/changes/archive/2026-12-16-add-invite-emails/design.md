# Design

## Context

- `createShare` in `src/app/actions.ts` generates the token, stores only its SHA-256 hash, and returns `/s/<token>` to the client. The raw URL exists only during that request.
- `src/lib/notifications/send.ts` owns the SMTP transport and runs with the Supabase secret key, on a schedule, never on behalf of a user request.
- `todo_shares` rows cascade-delete with their todo.
- `private.canonical_email` already implements the address equivalence used for invite matching.

## Goals / Non-Goals

**Goals:**
- Send invitations without persisting raw tokens and without using the secret key in a user request.

**Non-Goals:**
- A retry queue for invitation emails. A failure is shown to the owner, who has the link.
- Bounce or open tracking.

## Decisions

### Send inline, in the `createShare` action
After the share insert succeeds, the action sends the email with the token it already holds and returns the outcome (`sent`, `failed`, `limited`, `skipped`) alongside the path. SMTP timeouts bound how long the form waits.

Alternative: reuse the notification queue. Rejected: the queue would have to store the raw URL, which defeats hashing the token.

### Authorize and count in one database function
A `security definer` function, called with the user's own session, takes the share id. In one transaction it takes a per-user advisory lock, checks that the caller owns an active invite-mode share with no earlier attempt, checks the count of the caller's attempts in the last 24 hours, records the attempt, and returns the stored `invited_email`. The action sends only to the returned address.

Attempts live in their own table keyed by user, with `share_id` set to null on delete, so deleting a todo does not free up quota. Users get no direct grants on it. A failed send still counts, otherwise failures are a way around the limit.

Alternative: count in the action. Rejected: racy, and bypassable by direct API calls.

### Build the URL from `APP_URL`
The link in the email uses `APP_URL`, never the request's `Host` or `Origin` header, which a caller controls.

### Extract the transport only
Move transport construction into a shared mail module used by both senders. The secret-key client and claiming logic stay in `send.ts`.

### Remembered addresses in their own table
`invite_contacts`: owner, canonical address (unique per owner), address as last typed, last invited time. Upserted by a trigger on invite-mode inserts into `todo_shares` and backfilled in the migration. Owners get `select` and `delete` on their own rows.

Alternative: derive suggestions from `todo_shares`. Rejected: they would disappear with deleted todos, and removing one would mean altering shares.

### Filter suggestions on the client
The list is one person's invite history, so it is small. Load it with the page and filter in a combobox following the ARIA pattern. A native `<datalist>` was considered and rejected: it cannot offer per-item removal. Keep the source of suggestions separate from the combobox, since `add-google-contacts` adds a second source.

## Risks / Trade-offs

- [Spam through the app] → Fixed template without todo content, per-user limit, one email per share. The sender's display name is still user-controlled: escape it in HTML, strip line breaks, and cap its length.
- [Many accounts, 20 emails each] → Not addressed here. A global cap belongs with production deployment if it becomes real.
- [Mistyped address] → The stranger gets a name and a link that reveals nothing without the invited account. The owner can revoke, and remove the suggestion.
- [Slow mail server delays the form] → Connection and socket timeouts, then report `failed`.

## Migration Plan

One additive migration. Rolling back the app leaves two unused tables and a trigger.
