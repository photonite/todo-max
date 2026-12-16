# Design

## Context

See proposal.md for the event table and specs/ for behavior. Relevant current state:

- Events originate in several places: `accept_share`, `reject_share` and `revoke_share` are `security definer` functions; status changes arrive through `set_todo_status` **or** a direct owner update; deletion is a direct owner delete.
- `private.guard_todo` already validates status transitions, and `private` holds helpers that are not exposed through the API.
- `LiveRefresh` in `src/app/_components/live-refresh.tsx` already subscribes to Realtime with the user's session.
- The app has no background process and no server-side secret today.
- Supabase's local test inbox is running, but its `smtp_port` is commented out in `supabase/config.jsonc`.

## Goals / Non-Goals

**Goals:**
- A notification cannot be skipped by calling the API directly, and cannot be forged.
- Switching from the test inbox to Resend is configuration only.

**Non-Goals:**
- Choosing how the sender is scheduled in production.
- Notification preferences or unsubscribe.

## Decisions

### Notifications are written by the database, in the same transaction as the event
Triggers on `todos` (status change, before delete) and `todo_shares` (accepted, declined, revoked) insert the rows, using `auth.uid()` as the actor. This covers every path to an event and rolls back with it.

Alternative: insert from Server Actions. Rejected: direct API calls would produce no notification, and the event and its notification could diverge.

Details that are easy to get wrong:
- The status trigger must ignore `open -> accepted` (reported by the share trigger) and the reset to `open` during a revoke (reported as the revoke).
- The delete trigger runs `before delete`, while the share row still exists.
- Cascades from deleting a user account have no `auth.uid()` and create nothing.

### One table is both the inbox and the outbox
`notifications`: `id`, `user_id` (addressee, cascade), `kind`, `todo_id` (`on delete set null`), `share_id` (`on delete set null`), `actor_name`, `todo_title`, `created_at`, `read_at`, and for email `email_due_at` (null means no email), `email_sent_at`, `email_dropped_at`, `email_attempts`.

Users get `select` on their own rows and a column-level `update (read_at)`. No insert or delete grants. The table is added to the Realtime publication for toasts.

Alternative: a separate outbox table. Rejected: it is strictly one email per notification, and "was it read?" is part of the send decision.

### Whether an email is still true is decided when it is claimed
`claim_due_emails()` locks due rows with `for update skip locked`, marks stale ones dropped, and returns the rest with the addressee's confirmed email from `auth.users`. A row is stale if it was read, a newer notification exists for the same todo and addressee, the share is no longer active, the todo is gone, or the todo's status contradicts the event. It is executable only by the service role.

Evaluating at claim time means no code path has to remember to cancel anything.

Claiming pushes `email_due_at` forward as a short lease and increments `email_attempts`; success sets `email_sent_at`. A crashed run is retried after the lease, and rows stop being claimed after five attempts. This is at-least-once: a crash between the SMTP send and recording it can duplicate one email.

### Sending is a secret-protected route handler
`POST /api/notifications/send` checks a bearer secret in constant time, claims, sends over SMTP with nodemailer, and records the outcome. It responds with counts only. In development, `src/instrumentation.ts` calls it on an interval so no extra process is needed; in production any scheduler can call it.

Alternatives: `pg_cron` + `pg_net` (needs the database to reach the app, awkward locally), or sending inline after the Server Action (cannot do the delay or retries).

The route is the only user of `SUPABASE_SECRET_KEY`. User requests keep using the user's session and RLS.

### SMTP locally and later
`SMTP_URL`, `MAIL_FROM` and `APP_URL` come from the environment. Locally `SMTP_URL` points at the test inbox after uncommenting `smtp_port`; Resend offers SMTP, so deployment changes only these values. With `SMTP_URL` unset, the sender does nothing and in-app notifications work as normal.

## Risks / Trade-offs

- [A trigger bug would make accepting, completing or deleting a todo fail] -> Database tests for every event through both the functions and direct updates; existing sharing tests must pass unmodified.
- [A leaked secret key bypasses RLS] -> Server-only variable, never `NEXT_PUBLIC_`, imported only by the sender module.
- [At-least-once delivery can duplicate an email after a crash] -> Accepted; the window is small and the cost is one extra email.

## Migration Plan

One additive migration. No backfill: only events after it is applied create notifications. Rollback drops the triggers, functions and table.
