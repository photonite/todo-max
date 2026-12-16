# Design

## Context

See proposal.md for motivation. What constrains the approach:

- "Is this person on this todo?" is answered in two ways today. Most policies and functions call `private.owns_todo` and `private.is_recipient`. About twenty places read `todo_members` directly: `guard_todo` (is it shared?), the notification triggers and `add_comment` (who to tell), `claim_due_emails` (may we still email them?), `is_connected` (may they see each other's profile?).
- All writes to sharing state go through security definer functions that lock the todo row first.
- Clients read `todos` directly under RLS, and receive `todos` rows over Realtime.
- The local database has real data.

## Goals / Non-Goals

**Goals:**
- One definition of who is on a todo, used by access checks, notifications, emails and assignment alike.
- A client never holds the identifier of a todo above the highest one its user can see.
- No state that has to be fanned out when someone joins or leaves higher up.

**Non-Goals:**
- Moving todos between parents. `parent_id` never changes, which is also what rules out cycles.
- Per-subtask exclusion of someone who is on the parent.

## Decisions

### A subtask is a row in `todos` with `parent_id`

`parent_id uuid references todos (id) on delete cascade`, null for top-level todos, immutable after insert, and only insertable through `add_subtask(parent, title)`, which checks the caller is on the parent and that the depth stays within 10. Comments, activity, invites, links, pins and notifications already hang off `todos.id`.

*Alternative: a `subtasks` table.* It would need its own comments, activity and sharing, which is the opposite of "a normal todo".

### Access is computed by walking up, not copied down

A private `people_on(todo_id)` returns the owners and active members of the todo and of each todo above it, via a recursive query bounded by the depth cap. `is_recipient(t)` becomes "in `people_on(t)` and not `t`'s owner", which gives inheritance to every existing policy that calls it. Each direct read of `todo_members` is reviewed and either moved to `people_on` or kept on purpose (leaving and removal act on direct membership).

`manages_todo(t)` is "owns `t` or any todo above it", for rename, due date, delete, invites and links. `owns_todo` keeps its meaning.

*Alternative: copy members into each descendant.* Simple reads, but every join, leave and removal becomes a write to a whole subtree, and a missed one is a privacy bug that persists.

### `parent_id` is not readable by clients

Table-level select on `todos` is replaced with a column grant that omits `parent_id`. The link is exposed only by a security definer function returning `(todo_id, parent_id)` for pairs where the caller can see both. The board, the counts and Back are built from it. Someone invited in the middle gets no row for that todo, so "has no parent" and "has a parent you can't see" are the same answer.

Realtime `postgres_changes` payloads must honor the column grant. This is verified with a real subscription as a guest before any UI is built; if it does not hold, `parent_id` moves to a private side table keyed by todo id and nothing else here changes.

*Alternative: RLS only, and don't render the field.* The value would be in the guest's network tab.

### Status

`guard_todo` keeps its rules for top-level todos, plus: the owner may start if they are an assignee. For a row with `parent_id` it allows `open`, `in_progress` and `done` in any direction regardless of who is on it, and `accept_share` skips its `open -> accepted` update. `accepted` means "someone took up the invitation", and deriving it for subtasks would mean rewriting a subtree's statuses on every join and leave above it.

### A todo waits for its subtasks

A before trigger refuses `done` while a direct subtask is not done; direct is enough, by induction. To keep that true, an after trigger reopens a done parent when a child is inserted or leaves `done`, which cascades upward. In the database rather than in `set_todo_status`, so undo and direct writes are covered too.

### Assignees are their own table

`todo_assignees (todo_id, user_id)`, readable by people on the todo, written only through `assign_todo` and `unassign_todo`, which check that both caller and assignee are in `people_on`. When a membership ends, the same transaction deletes that person's assignments on every todo in the subtree they are no longer on. The assignment email is one more kind in the existing outbox, dropped at claim time if the row is gone.

### Ownership moves by update

`leave_todo` and `remove_member` reassign `owner_id` of the leaver's subtasks under that todo to that todo's owner, in the same transaction. Locks are taken top down.

### Color and paper are copied down

`add_subtask` copies them from the parent and a trigger propagates changes down the subtree. Someone invited in the middle needs them to render the note and cannot read the top.

### Completion emails for a subtask have their own recipients

For a row with `parent_id` the status trigger schedules for the set {subtask owner, parent owner} minus the actor, and schedules nothing on reopen. Stale-email dropping is unchanged: it already keys on todo and recipient.

### Parent activity is written by triggers on the subtask

Insert, completion, reopening and delete of a row with `parent_id` log against its direct parent, with the title snapshotted. The delete trigger does nothing when the parent itself is going.

### Closing goes up one level

The frame's single close function takes its destination from the open screen: the parent's URL when there is one, otherwise the board. A pinned subtask's note links with a marker in the query string, which makes the destination the board. The unsaved-input check is unchanged.

## Risks / Trade-offs

- [A direct `todo_members` read is missed, so someone is not notified or, worse, is emailed after losing access] → Task 2.3 reviews every such read, and pgTAP covers them with five viewers: top owner, top member, someone invited in the middle, someone invited at a leaf, outsider.
- [Recursive policy evaluation slows the board] → Depth is capped at 10 and each step is a primary-key lookup. Index `todos (parent_id)`, and time the board query with a few hundred nested todos.
- [A column grant breaks an existing `select *` or an embed] → `TODO_COLUMNS` is already explicit. The full existing suites run after the grant changes.
- [An invite gives more over time, as subtasks are added under it] → Intended. The inviter is warned in those words.
- [Someone invited in the middle infers a parent from the faces of people they don't know] → Accepted. They need to see who they are talking to.
- [Realtime does not apply RLS to DELETE events, so every subscriber receives the bare id of every deleted todo, including a parent they can't see, at the moment it is deleted] → Existing behavior for all todos. The event has no title, content or link to anything else. Not addressed here.
- [A creator deletes their account and their subtasks cascade away with it] → Same as their todos today. Not addressed here.

## Migration Plan

One additive migration plus replaced functions and a changed grant. Existing todos have `parent_id` null and no assignees, and behave as before. Back up the local database first and compare todos, members, activity, comments and notifications before and after. Rollback is reverting the code and restoring the previous functions; the column and table can stay.
