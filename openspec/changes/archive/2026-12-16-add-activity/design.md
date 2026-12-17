# Design

## Context

See proposal.md for motivation. What shapes the approach:

- Description history already exists as a trigger-written, read-only table with a name snapshot (`todo_description_history`). Activity generalizes it.
- Every other event already passes through the database: column updates on `todos`, or one of the security definer functions (`accept_share`, `reject_share`, `invite_to_todo`, `withdraw_invite`, `replace_todo_link`, `turn_off_todo_link`, `remove_member`, `leave_todo`, `undo_complete`).
- `todo_invites` is readable only by the todo's owner. Members read the database directly with their own session, so anything in a row they can select is visible to them regardless of what the UI renders.
- History is currently embedded in the list query for every todo.
- The user's local database has real history rows.

## Goals / Non-Goals

**Goals:**
- One table that comments can later sit beside in the same feed, without designing for comments now.
- Privacy of invited addresses enforced by the database.

**Non-Goals:**
- Reconstructing events that were never recorded.
- Grouping or collapsing entries, filtering, or a cross-todo activity page.
- Changing notifications.

## Decisions

### A dedicated `todo_activity` table

`id`, `todo_id` (cascade delete), `kind` (checked), `actor_id` (set null), `actor_name`, `subject_id` and `subject_name` (the removed person), `invite_id`, `previous`, `next`, `created_at`. `select` is granted to `authenticated` under an owner-or-current-member policy; no insert, update or delete is granted. Names are snapshotted at write time, as history does today.

Alternatives: deriving the feed from existing timestamps (`joined_at`, `accepted_at`, ...) loses actors and repeated events, such as leaving and rejoining. Reusing `notifications` is wrong shape: it is per recipient, skips the actor, and rows are retracted on undo.

### Triggers for column changes, explicit calls for actions

- An `after insert or update` trigger on `todos` writes created, renamed, due date, description and status entries.
- The sharing functions call one private helper, `private.log_activity(...)`, for membership, invite and link entries.

Triggers alone can't tell these apart: replacing a link is a revoke plus an insert (would log "off" then "on"), leaving and being removed are the same update, and `remove_member` also revokes pending invites as a side effect (must not log "withdrew"). The function knows the intent. A function that changes nothing (double-click, already revoked) must log nothing.

### Status entries are classified, not mirrored

- to `in_progress` from `accepted`: started
- to `done`: done
- from `done`, outside an undo: reopened
- while `private.is_undo()` is true: undone
- anything else (`open` to `accepted` on join, back to `open` when the last member goes): no entry

### The address is joined in, never copied

Invite entries store `invite_id` only. The client resolves the address by joining `todo_invites`, whose existing RLS returns it to the owner and nothing to a member, so there is no new masking logic. Invites are revoked rather than deleted, so the join keeps working.

A declined entry is written with `actor_id` and `actor_name` null. The session performing the decline is the invitee's, so the default "actor = current user" would reveal who was invited.

Alternative: an `email` column hidden by column privileges. Owner and members share the `authenticated` role, so that would need a view or RPC for no gain.

### Loaded on the todo screen only

Activity is fetched for the open todo and removed from the list query, since it grows without bound and the board doesn't show it. The screen shows the newest 3, with the older ones behind a toggle. `todo_activity` joins the Realtime publication; link events reach members through it and through nothing else.

The share warning needs only "are there `renamed` or `description` entries for this todo", which the same fetch answers.

### The note is one surface

Editing, people and sharing render inline on the note instead of replacing it or opening a modal, so the context stays visible. Escape closes the people details before it closes the note.

Color and paper save on click through their own action. The edit form no longer submits them, so saving text can't revert a color changed in the meantime.

The date picker uses the native popover attribute: top layer, Escape and outside-click dismissal come from the browser, and it works inside the create dialog. Only positioning is ours.

Alternative: the native date input. Rejected after trying it; it looked foreign on the note.

### Wording lives in the app

Rows store `kind` and values. A pure function maps a row plus the viewer to the sentence ("You invited mia@example.com", "Lena invited someone"), unit tested per kind and role.

## Risks / Trade-offs

- [An invited address or decliner leaks to members] -> Database tests read `todo_activity` as a member and assert on whole rows, not on rendered text.
- [Losing existing history when the old table is dropped] -> Copy and drop in one migration transaction, which raises if the copied count differs. Back up the local database first and compare after.
- [A logging failure blocks the action it describes] -> Accepted: entries are written in the same transaction, so the log can't disagree with the data.
- [Former members' names are visible to later joiners] -> Intended (all participants see all activity); stated in the privacy policy.
- [Renames now keep old titles, which were previously gone for good] -> Included in the warning before sharing and in the privacy policy.

## Migration Plan

One migration: create the table, policy and publication entry; copy history rows as `description` entries in original order; assert counts; replace the trigger and functions; drop `todo_description_history` and its trigger. App and migration ship together. Rollback is restoring the backup; nothing is deployed yet.
