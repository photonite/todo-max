# Proposal

## Why

People on a shared todo can change it but can't talk about it: "which day?" has to happen in another app. The activity feed already tells everyone what happened, so comments belong in it, next to the events they are about.

## What Changes

- The owner and current members of a todo can post text comments on it. Authors can edit and delete their own; the owner can delete anyone's. Edits and deletions are recorded in the activity; a deleted comment keeps none of its text.
- Comments and activity are shown as one timeline on the todo screen, oldest first, with the input at the bottom. Events become small grey lines between comments. Older entries are revealed a page at a time, above.
- Web addresses in a comment are clickable. Google Docs, Sheets, Slides and Drive links are shown as a chip with an icon and a label. No previews, no file names, no new Google permission.
- A set of 48 emoji is drawn in OpenMoji's color style wherever people's text is shown on a todo: comments, titles and descriptions, each with a picker where it is written. Other emoji stay as the system draws them.
- New comments notify the owner and members, grouped into one notification per todo until it is read, and by email: one email per todo, then nothing until the recipient has looked. Opening the todo counts as reading.
- The warning shown before sharing, and the privacy policy, cover comments, since people who join later can read earlier ones.

- Added while trying it: buttons are standardized; closing a todo puts its forms away, asks before discarding unsaved input and animates out; the due date on a board note fits on one line.

Not in this change: polls, subtasks, reactions, mentions, file uploads, link previews, restyling the app's own emoji buttons.

## Capabilities

### New Capabilities

- `comments`: Posting, editing, deleting and reading comments on a todo, including how links in them are shown.
- `ink-emoji`: The limited set of hand-drawn emoji, where it is used and how comments are written with it.

### Modified Capabilities

- `activity`: The todo screen's feed becomes one oldest-first timeline of events and comments.
- `notifications`: Grouped comment notifications, comment emails, and reading by opening the todo.
- `todo-sharing`: The warning before sharing also applies when the todo has comments.
- `todos`: Closing a todo, and the due date on a board note.
- `public-pages`: The privacy policy covers comments and credits OpenMoji.

## Impact

- One migration: a new table for timeline entries with its access rules and functions, new columns and a new kind on `notifications`, and a replaced `claim_due_emails`.
- UI: the activity section of the todo screen, the board note title, the notifications bell, notification copy and email templates.
- 48 SVG files from OpenMoji (CC BY-SA 4.0) added to the repository, with attribution. No new runtime dependency and no new external service.
- Emails keep relying on the existing sender, which in production still needs a scheduler. That remains part of deploy.
