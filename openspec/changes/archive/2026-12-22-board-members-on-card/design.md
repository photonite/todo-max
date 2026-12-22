# Design

## Context

`people_on(todo)` is the one answer to "who is on this todo": the owner, direct members of it or any todo above it. Notifications, emails, attachments, deletion and assigning all read it, and `todo_overview()` hands it to the client as `people`, which `view.ts` shows (people that are not the owner or a direct member are "inherited" from a parent and have no remove control). Board access is separate: `has_board_access` walks the todo's lineage looking for a `board_cards` row on a board the caller is on. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Board members appear among a todo's people and can be assigned, computed from the boards as they are now.
- Nothing is stored per todo for this, so moving a card off the board or someone leaving needs no restore step.

**Non-Goals:**
- Notifying board members, or making them recipients of emails, attachment or deletion notices.
- Any change to direct membership, removal, leaving, or to who may act on a card.
- Assigning notes, which the database refuses.

## Decisions

**A second function, `people_shown_on`, not a change to `people_on`.** `people_on` is read by every notification path, so adding board members to it would notify them, which was ruled out. The new function is `people_on` plus the owner and active members of every board whose `board_cards` hold the todo or one above it (the same lineage walk as `has_board_access`). It is used by `todo_overview()` for `people`, and by `assign_todo`'s "is this person on it" check. The board half is its own function, `board_people_on`, so the overview can report it separately. Alternative: a flag on `people_on`, rejected because every existing caller would have to be audited to pass it.

**Derived, not copied into `todo_members`.** Copying would make "recovers its own collaborators" a restore problem and let direct and board people become indistinguishable. Derived, the list is right the moment the board changes, and a person who is also a direct member is one row in the union.

**The overview also says who is there through a board.** `todo_overview()` gains `board_people`, the board part of `people`. `view.ts` already shows people beyond the owner and direct members without a remove control, but the people panel labels all of them "from the todo above", which would be wrong for a board member; the panel reads `board_people` to say "from the board" instead. Alternative: one neutral label for both, which says less than either.

**Assignments are cleared by the database when the list shrinks.** Today `settle_departure` deletes assignees who are no longer in `people_on`; it moves to `people_shown_on`. Two more places shrink the list and get the same cleanup: a `board_cards` row is deleted (or its board changes), and a `board_members` row ends. Each clears assignees of the affected todos and their subtasks who are no longer in `people_shown_on`. A later return does not restore them. Alternative: filter stale assignee rows at read time, which keeps rows nobody sees and brings back old assignments when a card returns to a board.

**Live updates ride on `board_access_events`, and reach everyone shown on the card.** Board changes already signal the board's own people. A direct member outside the board, or someone reaching the card through another board, is not one of them, so the same statement that signals the board also signals every person shown on the affected card (or on all cards, when membership changes) and what is under it, writing the rows in user order so two changes cannot each hold a row the other wants. It only refreshes their screen; nobody becomes a notification recipient.

**Profiles are readable for anyone shown on a card the reader is shown on.** `is_connected` gains a branch: the person is on a board whose card, or something under it, shows the reader. Without it a direct member outside the board gets board members' ids and sees "Someone" with no photo. The board itself stays unreadable to them. Cost: that branch scans the cards of the other person's boards, and only runs when the earlier branches did not already connect them.

**Assigning waits on the board, not the todo.** Every change to who is on a board (leaving, removal, a card added or taken off) already holds the board's row until it commits, and its deferred cleanup runs just before. `assign_todo` takes that row `for share`, for the boards the todo is on, before checking who is shown: it either waits for the change and refuses, or the change waits for it and clears the assignment. The cleanups take no locks of their own, because a lock taken at commit can deadlock with a todo being deleted (which holds the todo and wants the placement the other change holds). Checked with two real sessions: assign against leave leaves nobody assigned; deleting a todo against taking its card off the board, and two crossing board changes, do not deadlock.

**An assigned email may reach a board member.** `claim_due_emails()` keeps every other kind of email to people on the todo (`people_on`), and lets `assigned` go to anyone shown, because being assigned is the one thing a board member is told.

## Risks / Trade-offs

- [`people_shown_on` is evaluated per todo in the overview] → it is the same lineage join the access check already does; check the overview's plan on a board with many cards before shipping.
- [A person is on a todo through two boards and leaves one] → the cleanup compares against `people_shown_on`, so they stay assigned while still on the other board.
- [Moving a card between two shared boards] → treated as a removal followed by an add, so an assignee who is on both boards would be cleared if the cleanup runs between the two; do the move in one statement and run the cleanup after it.
- [Assign notifies the assignee] → existing behaviour for anyone assigned by someone else; board members are not special.
- [Cleanup waits on a todo being assigned] → only the server's transaction waits, for as long as that one assignment takes; the app saves in the background, so the screen is not held.
- [Signals touch every person on every card of a board when its membership changes] → membership changes are rare and the insert is one statement; card moves signal only that card.

## Migration Plan

One migration: `board_people_on` and `people_shown_on`, `todo_overview()` (with its new column) and `assign_todo` switched to them, the cleanup in `settle_departure` and the two triggers. No backfill: nothing is stored, and existing assignees are all still people on their todos. Rollback re-creates the old definitions; assignments cleared in the meantime are not restored.

## Open Questions

None that change the specs or the tasks.
