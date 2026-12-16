# Proposal

## Why

The owner of a shared todo shouldn't have to keep checking on it. They should be told when the other person finishes, including when the app is closed.

## What Changes

- When the recipient marks a shared todo as done, record a notification for the owner. The stored notification is the source of truth for both channels.
- Show it in the app: a live toast when the owner is online, and a badge for unread notifications.
- Email the owner through Resend.
- A failed email does not undo the completion or lose the in-app notification.

Out of scope: push notifications, digests. To settle when this change is fully planned: whether other events (accepted, reopened) also notify, and whether email can be turned off.

## Capabilities

### New Capabilities

- `completion-notifications`: creating, delivering (in-app and email), and reading notifications about finished shared todos.

### Modified Capabilities

None.

## Impact

- Depends on `add-todo-sharing`.
- Database: new notifications data.
- New external dependency: Resend (API key, verified sending domain).
