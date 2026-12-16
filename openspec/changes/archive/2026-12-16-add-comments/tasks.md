# Tasks

## 1. Comments in the database

- [x] 1.1 Migration: `todo_entries` with RLS, Realtime, and `add_comment`, `edit_comment`, `delete_comment`; verify with pgTAP for owner, member, outsider, removed member, forged author, length limits, editing and deleting by the wrong person, and that a deleted comment keeps no text
- [x] 1.2 Comment notifications in the same functions: kind, grouping columns, partial unique index, upsert, decrement on delete, and `mark_comments_read`; verify with pgTAP for first comment, grouping, after reading, deleting the only comment, edits being silent and the author not being notified
- [x] 1.3 Replace `claim_due_emails` to return count and names; verify with pgTAP for a burst, already emailed, re-armed, read in time, deleted in time and access ended, and that the existing notification tests still pass

## 2. Timeline on the todo screen

- [x] 2.1 Pure functions to merge events and comments oldest first and to tokenize links and Google file addresses; verify with unit tests including ties, deleted rows, unsafe schemes, trailing punctuation and look-alike hosts
- [x] 2.2 Server actions for posting, editing and deleting a comment; verify with unit tests for validation and for a failed call returning the user's text
- [x] 2.3 Replace the activity section with the timeline: comments, grey event lines, older entries paged above, composer at the bottom, edit and confirmed delete, live updates; verify in a browser run as owner and member, and update the existing activity suite for the new order and paging
- [x] 2.4 Extend the sharing warning to todos with comments; verify in the browser with a commented, never-edited todo and with an untouched one

## 3. Notifications

- [x] 3.1 Copy for the grouped notification and its email, without comment text; verify with unit tests for one author, two authors, three or more, and singular and plural counts
- [x] 3.2 Bell: order by last update, toast on a grouped update; verify in the browser that a second comment updates the same row and toasts
- [x] 3.3 Mark the notification read while the todo is open and visible; verify in the browser for opening from the board, a comment arriving while open, and a hidden tab
- [x] 3.4 End to end against the local inbox; verify that two quick comments produce one email, a third produces none, and a comment after reading produces a new one

## 4. Drawn emoji

- [x] 4.1 Vendor the 24 OpenMoji black SVGs with their license file; verify every character in the spec has a file and each loads
- [x] 4.2 `Rich` text component used for comments, titles on the board and screen, and descriptions; verify with unit tests for matching, variation selectors and emoji outside the set, and in the browser in light and dark
- [x] 4.3 Picker in the composer; verify in the browser inserting at the cursor, keyboard use, Escape leaving the todo open, and fit at 375px
- [x] 4.4 Privacy page: comments and the OpenMoji credit, and a README paragraph; verify `/privacy` covers both new scenarios

## 5. Integration

- [x] 5.1 Back up the local database and apply the migration to it; verify todos, activity and existing notifications are unchanged
- [x] 5.2 Run lint, type check, unit tests, database tests, the build and all browser suites; verify all pass, including no horizontal scrolling at 375px with a long comment and a long link

## 6. Refinements from trying it

- [x] 6.1 Color emoji, 48 of them, with the picker also in comment editing and in the title and description fields; verify with unit tests and in the browser
- [x] 6.2 Comment edits and deletions in the activity, with a second migration applied to the local database after a backup; verify with pgTAP and in the browser
- [x] 6.3 Comments as a conversation on paper slips, hover actions, standardized buttons; verify in the browser
- [x] 6.4 Closing a todo: put forms away, ask before discarding, animate out; verify in the browser for Back, Escape, a click outside, keep and discard
- [x] 6.5 Due date on one line on a board note, with overdue still marked by more than color; verify in the browser
