# Tasks

## 1. Invitation emails

- [x] 1.1 Add the migration for the attempts table and the function that authorizes, counts and records an invitation email; verify with database tests for owner, non-owner, link mode, revoked share, second request, the 20th and 21st attempt, the 24-hour window, and deleting todos not resetting the count
- [x] 1.2 Extract the SMTP transport into a shared mail module and add the invitation template; verify with unit tests that the email has the sender's name and `APP_URL` link, escapes the name and contains no todo fields, and that existing notification email tests still pass
- [x] 1.3 Send from `createShare` and return the outcome; verify with action tests for sent, deselected, link mode, mail failure, unconfigured and over the limit, each still returning the link
- [x] 1.4 Add the checkbox and the outcome messages to the share panel; verify in the browser that an invite arrives in the test inbox and its link opens the accept screen
- [x] 1.5 Document invitation emails and the daily limit in the README; verify the documented local steps work as written

## 2. Recipient suggestions

- [x] 2.1 Add the migration for `invite_contacts` with RLS, the upsert trigger and the backfill; verify with database tests for backfill, Gmail variants appearing once, survival after todo deletion, removal, re-adding, and another user reading or deleting nothing
- [x] 2.2 Add the action to remove a suggestion; verify with action tests including a signed-out caller
- [x] 2.3 Replace the address input with a combobox fed by the remembered addresses; verify in the browser with mouse and keyboard: substring match, recency order, Enter selecting without submitting, free entry, and removal

## 3. History warning

- [x] 3.1 Show the warning in the share panel when the todo has description history; verify in the browser in both modes, and that a todo with no history shows none

## 4. Integration

- [x] 4.1 Run lint, unit tests, database tests and the build, and rerun the sharing and notification flows end to end; verify all pass
- [x] 4.2 With two real accounts, invite by email, accept from the email link, then share a second todo with the same person using a suggestion; verify both work
