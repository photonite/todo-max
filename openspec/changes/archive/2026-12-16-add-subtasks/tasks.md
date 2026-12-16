# Tasks

## 1. Model and access

- [x] 1.1 Migration: `parent_id`, index, column grant without `parent_id`, and the function exposing visible `(todo_id, parent_id)` pairs; verify against a real Realtime subscription as a guest that no payload contains `parent_id`, and switch to the side-table fallback from design.md if one does
- [x] 1.2 `people_on`, `manages_todo` and the new `is_recipient`; verify with pgTAP on a three-level tree that todos, activity, comments, members and profiles are readable or not for top owner, top member, someone invited in the middle, someone invited at a leaf and an outsider
- [x] 1.3 `add_subtask` with membership and depth checks, and color and paper propagated down; verify with pgTAP including the tenth level, a guest and an outsider
- [x] 1.4 Status rules for subtasks in `guard_todo` and `accept_share`; verify with pgTAP for joining, starting, completing, reopening and undo
- [x] 1.5 Rename, due date, delete, invites, invite emails and links through `manages_todo`; verify with pgTAP for creator, an owner two levels up, another member and a guest
- [x] 1.6 Leaving and removal: access to the subtree, ownership transfer, direct invites surviving, removed people blocked from links below; verify with pgTAP
- [x] 1.7 Run all existing database tests; verify they pass (one `select *` on todos became `select id`, which the column grant requires)

## 2. Assignment, activity and notifications

- [x] 2.1 `todo_assignees` with `assign_todo` and `unassign_todo`, clearing on lost access, and the owner-may-start-if-assigned rule; verify with pgTAP for none, one, several, a target who is not on the todo, an outsider and a removed assignee
- [x] 2.2 Activity for assignment on the todo, and for added, done, reopened and deleted subtasks on the direct parent; verify with pgTAP, including that deleting a whole tree succeeds and that comments on a subtask add nothing to its parent
- [x] 2.3 Review every direct read of `todo_members` in notification triggers, `add_comment` and `claim_due_emails`, and move those that decide who is on a todo to `people_on`; add assignment and subtask-added notifications and subtask completion emails; verify with pgTAP for recipients, deduplication, never the actor, no email on reopen, and emails dropped after unassigning, unticking or removal from higher up
- [x] 2.4 Copy for the new activity lines, notifications and emails; verify with unit tests, including "You" forms and several assignees

## 3. Subtasks in the UI

- [x] 3.1 Subtasks section on the todo screen: lines with checkbox, title, count, status, due date, add field, live updates, unsaved-input check on the add field; verify in a browser run as owner and member, two levels deep
- [x] 3.2 Board: hide nested todos except the ones the viewer pinned, and show done/total on the note; verify in the browser at 375px and desktop, including pin, unpin, and ticking a pinned subtask from either place
- [x] 3.3 Subtask screen: parent named above the title, Back, Escape and outside click go up one level, Start, no color or paper, pin or unpin as on any todo, and Back to the board when opened from a pinned note; verify in the browser including opening from a notification
- [x] 3.4 Server actions for adding a subtask and the delete confirmation with a count of everything under it; verify with unit tests and in the browser

- [x] 3.5 A todo can't be finished before its subtasks, and reopens when unfinished work appears under it; verify with pgTAP and in the browser from the screen, a line and a board note

## 4. Assignment in the UI

- [x] 4.1 Assign control on the todo screen with the people on it, multiple selection, usable by keyboard and at 375px; verify in the browser for none, one and several
- [x] 4.2 Assignee photos on subtask lines and board notes, and the "assigned to you" mark; verify in the browser as an assignee and as someone else, live

## 5. Invited to a subtask

- [x] 5.1 Sharing controls on a subtask for its creator and owners above it, with the warning about what the person will see now and later; verify in the browser as creator, top owner and another member
- [x] 5.2 Someone invited in the middle, end to end: preview, accept, note on their board, comment, tick, their own subtask, Back to board, then joining the top; verify in a browser run that records every response and Realtime frame they receive and asserts none contains the id or title of anything above
- [x] 5.3 Their emails and deletion notice; verify against the local inbox that neither mentions anything above
- [x] 5.4 Privacy page and README: subtasks, assignment and what an invited person can see; verify `/privacy` says each

## 6. Integration

- [x] 6.1 Back up the local database and apply the migration to it; verify todos, members, activity, comments and notifications are unchanged
- [x] 6.2 Run lint, type check, unit tests, database tests, the build and all browser suites; verify all pass
