# Proposal

## Why

A shared todo only remembers one kind of event: description edits. Participants can't see who accepted, who started it, who ticked it done or who left, and comments are planned next and will want a feed to live in.

## What Changes

- Every todo gets an **Activity** feed on its note, newest first: who did what, and when.
- Logged: created, renamed, due date changes, description edits (with old and new text), started, done, reopened, completion undone, invited, invite accepted, invite declined, invite withdrawn, joined with the link, left, removed, and the invite link being turned on, replaced or turned off.
- Not logged: color or paper changes, pinning, and someone declining an invite link without joining.
- All participants see the same feed, including what happened before they joined.
- An invited email address is shown to the owner only. Members see "invited someone" and "an invite was declined". The address must not reach a member's browser at all.
- The separate "Description history" section is replaced by the feed. Existing history entries are carried over as description edits. Other past events are not reconstructed; logging starts when this ships.
- The warning shown to the owner before sharing, and the privacy policy, describe activity instead of description history.
- No new notifications or emails.
- The todo's note is redesigned around the feed: description under the title, people as stacked photos with sharing inline, editing in place with a popup date picker, and color and paper changed directly on the note. The status line goes, since the activity says the same.
- The footer sits at the bottom of short pages.

## Capabilities

### New Capabilities
- `activity`: the per-todo, append-only record of what happened on a todo, and who can see which parts of it.

### Modified Capabilities
- `todo-sharing`: description history moves into `activity`; the warning before sharing changes accordingly; people and sharing move inline onto the note.
- `todos`: the todo screen shows activity instead of description history and status text; editing in place, a due date picker, color and paper on the screen, and smaller compact controls.
- `invite-emails`: invitation emails must not contain activity (previously worded as history).
- `appearance`: tooltips appear after a short delay, stay on screen and can be dismissed.
- `public-pages`: the privacy policy describes what activity records and who sees it; the footer's position on short pages.

## Impact

- Database: new `todo_activity` table with RLS, written by triggers and the existing sharing functions, added to Realtime. `todo_description_history` is migrated into it and dropped.
- App: todo screen, People sheet, todo queries and view model, privacy page, README.
- The user's local database holds real history rows, so the migration is backed up first and verifies its copy before dropping the old table.
- No new dependencies or environment variables.
