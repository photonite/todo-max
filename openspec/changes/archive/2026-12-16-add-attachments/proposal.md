# Proposal

## Why

The files a todo is about usually live elsewhere. Today a link to one can only be pasted into a comment, where it has no name and sinks as the conversation grows. A todo should be able to hold them.

## What Changes

- A todo or subtask can have attachments: a name and a web link, listed on the todo itself. Nothing is uploaded.
- Two ways to add one, from a 📎 in the comment box: paste any `http(s)` link with an optional name, or pick files with Google's Drive picker, which fills in their names.
- The Drive option appears only when the server is configured for it. Pasting always works.
- Anyone on the todo can attach. Whoever attached it, and anyone who manages the todo, can remove it.
- Attaching and removing are recorded in the activity. Removing also erases the name from the activity.
- Attaching notifies the others on the todo in the app. No email.
- Board cards show 📎 and how many attachments the todo has.
- The attach box says that attaching doesn't share the file, and that everyone on the todo will see the name.

Also in this change: **Edit** lets anyone on a todo change its title and due date, not only its description.

Not included: uploads, previews or thumbnails, changing Drive permissions, renaming an attachment, emails about attachments, and converting links in existing comments.

## Capabilities

### New Capabilities
- `attachments`: named links held by a todo or subtask: adding by link or from Drive, seeing, opening and removing them, and who may do each.

### Modified Capabilities
- `activity`: adding and removing an attachment become recorded events.
- `todos`, `todo-sharing`, `subtasks`: title and due date become editable by everyone on the todo.
- `notifications`: attaching becomes an in-app notification, without email.

## Impact

- One additive migration: a `todo_attachments` table, two functions, two activity kinds, one notification kind.
- Todo screen, comment box, board cards, privacy page, README.
- New browser-side use of the Google Picker API with the `drive.file` scope. Two new public environment variables; no new npm dependencies. The owner of the Google Cloud project has to enable the Picker API and create a restricted API key.
