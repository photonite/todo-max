# Tasks

## 1. Database

- [x] 1.1 Add `todo_activity` with its policy, grants and Realtime publication; verify with database tests that the owner and current members read it, outsiders, removed and departed members read nothing, nobody can insert, update or delete directly, and deleting the todo deletes it
- [x] 1.2 Log created, renamed, due date, description and status entries from a trigger on `todos`; verify with database tests for each kind, two fields in one save, no entry for a no-op, color or paper, undo logging `undone` and not `reopened`, and no status entry on first join or last leave
- [x] 1.3 Log accepted, joined with link, left and removed from the sharing functions; verify with database tests for each, for rejoining, and that repeating a call that changes nothing adds no entry
- [x] 1.4 Log invited, withdrawn, declined and link on, replaced and off; verify with database tests that replacing gives one entry, a link decline and the invite revoked by a removal give none, and that a member selecting every column gets no address and no decliner identity
- [x] 1.5 Move description history into activity and drop the old table; verify on the throwaway database that rows seeded before the migration appear afterwards with the same author, time and texts, and that existing database tests pass against the new table

## 2. App

- [x] 2.1 Add the activity row type and the function that words an entry for a viewer; verify with unit tests for every kind, as the actor, as another member and as the owner
- [x] 2.2 Fetch activity for the open todo and drop history from the list query; verify with unit tests for the query and view model, and typecheck
- [x] 2.3 Replace the description history section on the note with the Activity section, including "Show all", old and new text for edits, and the empty state; verify in the browser at 375px and desktop, in both color modes
- [x] 2.4 Refresh the open note on new activity; verify in the browser with two users that a start, a join and a link being turned on appear without a reload
- [x] 2.5 Point the People sheet warning and link helper text at activity; verify in the browser that the warning shows after a description edit and after a rename, and not on an untouched todo

## 3. Docs and integration

- [x] 3.1 Update the privacy policy and README; verify `/privacy` covers the `public-pages` scenario and no user-facing text still says "description history"
- [x] 3.2 Run lint, unit tests, database tests and the build, and a browser pass over invite, accept, decline, join with link, edit, start, done, undo, reopen, leave and remove, checking the feed as owner and as member; verify all pass and no invited address is in any response to the member's browser
- [x] 3.3 Back up the local database and apply the migration to it; verify todos, members and notifications are unchanged and each existing history row is present as a description entry

## 4. Note redesign, from review

- [x] 4.1 Put the title in the header and the description under it, with people as stacked photos, and remove section labels and the status line; verify both browser suites pass and screenshots at 375px look right
- [x] 4.2 Show people details and sharing inline, with a share control for the owner; verify in the browser as owner and as member, with the link off and on
- [x] 4.3 Edit title, description and due date in place with a popup date picker; verify setting, changing and clearing a date in the browser, and the bottom sheet at 375px
- [x] 4.4 Move color and paper to the row with the delete control; verify with a unit test for rejected values, and in the browser that a change reaches a member live and the row fits on one line at 375px
- [x] 4.5 Show the newest three activity entries with older ones collapsed; verify expanding and collapsing in the browser
- [x] 4.6 Hover transitions, form button styles and footer position; verify lint, unit tests and both browser suites pass
- [x] 4.7 Replace the CSS tooltips with one shared tooltip and add the missing ones on the calendar arrows; verify in the browser the delay, keyboard focus, dismissal on click and Escape, and that touch taps still act at once
- [x] 4.8 Reveal older activity five entries at a time; verify first page, next page, last partial page and "Show less" in the browser
- [x] 4.9 On the board note, show the owner's photo left of the title, the due date with an icon at the right of the checkbox row, and icons in place of status and sharing text
- [x] 4.10 On the todo screen, show the last description editor's photo left of the description and align the due date with the people's photos
- [x] 4.11 Show tooltips above their control and only after the pointer moves
- [x] 4.12 Run lint, unit tests and both browser suites against all of 4.8 to 4.11
