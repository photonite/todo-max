# Design

## Context

See proposal.md for scope and specs/ for behavior. Relevant current state:

- `todos` has owner-only RLS; `todo_pins` allows pinning any todo the caller can select, so pins on shared todos need no change.
- `status` is text with a check constraint on (`open`, `done`).
- Mutations are Server Actions in `src/app/actions.ts`, using the user's session and `requireUser()`. The list query in `src/app/page.tsx` filters on `owner_id`.
- `src/app/auth/callback/route.ts` always redirects to `/`, and redirect URLs are allow-listed as exact URLs in `supabase/config.jsonc`.
- `cacheComponents` is on: anything reading cookies or request data renders inside `<Suspense>`.

## Goals / Non-Goals

**Goals:**
- Every permission in the specs holds against direct calls to the Supabase API, not just through the UI.
- Leave a clear place for `add-completion-notifications` to hook in (the transition to `done`).

**Non-Goals:**
- Comments, notifications, email delivery, restoring history.
- Link expiry and rate limiting.

## Decisions

### Data model

- `todo_shares`: `id`, `todo_id` (cascade), `mode` (`link` | `invite`), `token_hash`, `invited_email` (required iff invite), `recipient_id` (null until accepted), `accepted_at`, `revoked_at`, `created_at`. A partial unique index on `todo_id` where `revoked_at is null` enforces one active share.
- `todos.status` check gains `accepted` and `in_progress`. `todos.description_version integer not null default 0` is incremented whenever the description changes.
- `todo_description_history`: `id`, `todo_id` (cascade), `author_id`, `author_name`, `previous`, `next`, `created_at`. The name is stored with the entry because the owner can no longer read a former recipient's profile after a revoke.
- `profiles`: `id`, `display_name`, populated from Google metadata by a trigger on `auth.users` and backfilled for existing users. Needed to show sender, recipient and author names; `auth.users` is not exposed. A profile is readable by its user and by people connected to them through an active accepted share. No email column.

### Recipient writes go through database functions
RLS gives the recipient **select** on the todo through an accepted, unrevoked share, and no direct update. They write through narrow `security definer` functions (`set_todo_status`, `set_todo_description`) that check the caller and touch only their own column.

Alternative: an update policy for recipients plus a trigger rejecting changes to other columns. Rejected: it grants broad access and then subtracts, so every column added later is writable by default.

Status transitions are validated in the database for both roles, since the owner can also call the API directly. Accepting and revoking are functions too (`accept_share`, `revoke_share`), each a single transaction; `accept_share` locks the share row so concurrent acceptances serialize.

All `security definer` functions set an empty `search_path`, schema-qualify names, and have `execute` revoked from `public` and granted only to the roles that need them.

### History is written by a trigger
An `after update` trigger on `todos` inserts a history row when `description is distinct from` its old value, with `auth.uid()` as author. Owner and recipient paths are both covered and neither can skip it. No insert, update or delete grants on the history table.

Alternative: write history from the Server Actions. Rejected: a direct API call would leave no record.

### Stale edits are detected with a version number
Description saves from both roles carry the `description_version` the editor loaded and apply only if it still matches. `updated_at` was considered and rejected as the guard: status changes would cause false conflicts.

### Tokens and the public page
The URL is `/s/<token>`, token being 32 random bytes. Only its SHA-256 is stored. Because the token cannot be read back, the owner sees the URL once on creation; if they lose it, they revoke and share again.

The page calls one function, `get_share_preview(token)`, callable by `anon`, which decides what to return for the mode, state and caller. No table is readable by `anon`. Invite matching compares against the caller's confirmed email in `auth.users`, case-insensitively, through `private.canonical_email`, which also removes dots from Gmail local parts and maps `googlemail.com` to `gmail.com`. The address is stored as the owner typed it.

### Rejections
An invite has one eligible person, so rejecting sets `todo_shares.declined_at`, which the owner can read and receives over Realtime. A link can be opened by many people, so rejections are rows in `private.share_declines (share_id, user_id)`, unreadable through the API. Both are written only by `reject_share(token)`. Ending a link on the first rejection was rejected: anyone the link reached could kill it.

### Returning after sign-in
The share page stores its path in a short-lived, `SameSite=Lax` cookie before starting OAuth; the callback redirects to it only if it matches `/s/<token>`, then clears it. A `next` query parameter was rejected because it would complicate the exact-match redirect allow-list.

### Live updates
The list subscribes to Supabase Realtime changes on `todos` with the user's session and calls `router.refresh()` on an event, so data still loads through the existing Server Component. Revocation removes select access and therefore events, so the list also refreshes on `todo_shares` changes visible to the user and on window focus.

## Risks / Trade-offs

- [A `security definer` function is over-permissive] -> Database tests call each one as owner, recipient, outsider, former recipient and `anon`.
- [A link forwarded to the wrong person can be accepted by them] -> Inherent to link mode; invite mode exists for this, and the owner can revoke.
- [Link preview exposes the title to anyone with the URL, and the description and due date to anyone with the URL and a Google account] -> Accepted product decision; invite mode exists for todos where this matters.
- [History grows without bound] -> Acceptable at experiment scale; rows are at most about 4 KB.

## Migration Plan

One additive migration. Existing todos are valid under the new status constraint and start at `description_version` 0 with no history. Rolling back requires moving any `accepted` or `in_progress` todos to `open` first.
