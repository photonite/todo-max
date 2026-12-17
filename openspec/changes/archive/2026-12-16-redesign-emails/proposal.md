# Proposal

## Why

Every email the app sends is one unstyled sentence and a link. They don't look like todo-max, they don't say enough to decide whether to open the app, and an invited person who has never seen todo-max is told nothing about what it is.

## What Changes

- All seven emails (invite, assigned, done, subtask done, reopened, comments, invite declined) are drawn as a sticky note, in the todo's color where the reader may see the todo.
- Notification emails, which only go to people already on the todo, include its description, due date, subtasks with their ticks and, for comments, the text of the new comments.
- The invite email includes the todo's title in its body. Its subject stays without the title, and it still carries no description, due date, subtasks or comments.
- The invite email has two versions: an introduction to todo-max with three steps for an address with no account, and a short one for an existing user. An invite that also assigns a todo says so.
- Each email has a main action button and, where useful, a secondary one. Actions open the app with the step ready; nothing changes until the person confirms there.
- Small original hand-drawn illustrations on the invite, assignment and completion emails, embedded in the message.
- A plain-text version with the same information and links.
- Sharing and assigning by email use one address field, with the same suggestions in both places.

Out of scope: acting on a todo without opening the app, new kinds of email, reminders, notification preferences and unsubscribe.

## Capabilities

### New Capabilities
- `email-design`: how the app's emails look and render, including illustrations and the plain-text version.

### Modified Capabilities
- `invite-emails`: the invitation may contain the todo's title, and its content depends on whether the address has an account.
- `assignment`: inviting and assigning share one address field, with suggestions.
- `notifications`: notification emails may contain the description, subtasks and comment text, and carry actions.

## Impact

- `src/lib/notifications/` and `src/lib/sharing/invite-email.ts`: rendering.
- New migration: `claim_due_emails` and `claim_invite_email` return the extra content; a server-only lookup for whether an invited address has an account.
- Todo screen, share page and the post-sign-in return path: opening with an action ready.
- Privacy page: what emails now contain.
- No new runtime dependencies.
