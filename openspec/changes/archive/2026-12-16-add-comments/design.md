# Design

## Context

See proposal.md for motivation. What constrains the approach:

- `todo_activity` is append-only and written only by triggers and security definer functions. Participants can select from it and nothing else.
- The todo screen loads activity in `src/app/(app)/t/[id]/page.tsx` and `LiveRefresh` refreshes it from Realtime.
- `notifications` has one row per event, with `actor_name` and `todo_title` snapshots and the email outbox columns on the same row. `claim_due_emails` drops rows that are read or no longer true at claim time.
- The bell subscribes to `INSERT` on `notifications` only, and lists by `id desc`.

## Goals / Non-Goals

**Goals:**
- A shape that polls and subtasks can later be added to as new kinds, without another timeline.
- Keep `todo_activity` locked down exactly as it is.

**Non-Goals:**
- Designing the content model for polls or subtasks now.
- Collapsing runs of events, unread markers inside the timeline, or per-comment read state.
- A production scheduler for the email sender.

## Decisions

### A separate `todo_entries` table, merged with activity when rendering

`todo_entries`: `id`, `todo_id` (cascade), `kind` (only `text` for now), `author_id`, `author_name` (snapshot), `body`, `created_at`, `edited_at`, `deleted_at`. RLS select for owner and current members, same predicate as activity. No insert, update or delete grants: writes go through `add_comment`, `edit_comment` and `delete_comment`, which set the author from `auth.uid()` and check the role.

The page fetches both tables and merges them by `created_at`, ties broken by table then id, in a pure function with unit tests.

*Alternative: a `comment` kind in `todo_activity`.* One query instead of two, but the table would stop being append-only and would grow mutable columns that only some kinds use, more so with polls.

### Deletion is an update

`delete_comment` sets `deleted_at` and nulls `body` in one statement. The select policy still returns the row and the merge skips it. Realtime `DELETE` events cannot be filtered by `todo_id` and carry no row for RLS to check, while an `UPDATE` reaches exactly the people who should refresh.

### One unread notification row per recipient and todo

`notifications` gains kind `commented`, `comment_count`, `actor_names text[]`, `first_entry_id` and `updated_at`. A partial unique index on `(user_id, todo_id) where kind = 'commented' and read_at is null` makes `add_comment` a single `insert ... on conflict do update` per recipient, which is also what makes two simultaneous comments safe.

On conflict the row increments the count, adds the author name if new and bumps `updated_at`. It does not touch `email_due_at`, `email_sent_at` or `email_dropped_at`, which is the whole of "one email until read": a sent row stays sent, and reading it means the next comment inserts a fresh row with a fresh due time.

`delete_comment` decrements unread rows with `first_entry_id <= entry id` for recipients other than the author, and deletes a row that reaches zero. A name can stay in `actor_names` after that person's last counted comment is deleted; recomputing names is not worth the extra query.

The bell orders by `updated_at desc` (backfilled from `created_at`) and subscribes to `UPDATE` as well, showing a toast only for an unread `commented` row whose count went up.

*Alternative: one row per comment, grouped in the UI.* Simpler writes, but the unread badge would count comments and the email rule would need a lookup of sibling rows at claim time.

### Reading by opening

A small client component on the todo screen calls `mark_comments_read(todo_id)` when mounted, when an unread row for the todo appears and on `visibilitychange`, in each case only if `document.visibilityState` is `visible`. It cannot be done during the server render: prefetches and background refreshes render the page without anyone looking.

### Emails reuse the outbox

`claim_due_emails` is replaced with a version that also returns `comment_count` and `actor_names`. The existing drop conditions (read, todo gone, addressee not involved, unverified address) already cover comment emails; a deleted-in-time comment is covered by the row no longer existing. `renderEmail` and `describeNotification` get the new kind.

### Links are tokenized, never injected

A pure function splits a body into text, link and Google-file tokens, and React renders them. No `dangerouslySetInnerHTML`. Google chips are decided by parsing with `URL` and comparing `hostname` exactly, so look-alike hosts fall through to plain links.

### Emoji are drawn at render time

The 48 color SVGs are vendored under `public/emoji/`. A `Rich` text component segments with `Intl.Segmenter`, matches graphemes against the set (ignoring the U+FE0F selector) and renders a match as an inline span with its SVG as the background, keeping the character in the DOM for copying and screen readers. Everything else passes through. We started with the black style masked in `currentColor`; color read better on the notes.

*Alternative: an emoji web font*, which is large for so few glyphs and can't be limited per element as easily.

### Comment history lives in activity

`edit_comment` writes a `comment_edited` row with the previous and next text, and `delete_comment` writes `comment_deleted` and nulls the text of that comment's earlier rows. Both carry `entry_id`. This is the one place a `todo_activity` row is changed after it is written, and only to remove text.

### Unsaved input is a registry of checks

Each form registers a "would closing lose something" check in a layout effect, so routes that Next keeps mounted but hidden don't count. The frame asks the registry before closing on Back, Escape or a backdrop click, and on `beforeunload`. The todo screen is remounted when it is shown again after closing, not while closing, because it stays on screen until the board has loaded.

## Risks / Trade-offs

- [A busy thread emails once and then goes quiet, so someone who ignores that email misses the rest] → Accepted; this is the agreed rule. The bell keeps counting.
- [Opening the bell marks everything read, which also re-arms comment emails for todos the user didn't open] → Consistent with existing behavior that the bell reads everything.
- [OpenMoji is CC BY-SA 4.0] → Keep the SVGs unmodified, ship the license file next to them and credit on the privacy page.
- [The timeline flips to oldest first, so existing browser tests that assume newest first will break] → Update them in the same task group as the UI.

## Migration Plan

Two additive migrations (comments, then their history) plus a replaced `claim_due_emails`. The local database has real data: back it up first and compare todos, activity and notifications before and after. Rollback is reverting the code; the new table and columns can stay unused.
