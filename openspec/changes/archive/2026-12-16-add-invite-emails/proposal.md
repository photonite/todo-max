# Proposal

## Why

An owner can restrict a share to one email address, but still has to copy the link and deliver it themselves, typing the same few addresses each time. The app already knows the address and already sends email, so it can deliver the invitation and remember who was invited.

## What Changes

- When sharing with a specific person, the owner can have todo-max email the invitation. On by default, sent immediately.
- The email names the sender and links to the invitation. It does not contain the todo's title, description or due date.
- A failed or refused email never loses the share: the owner still gets the link to copy.
- Each user can send at most 20 invitation emails in any 24 hours.
- The address field suggests addresses the owner has invited before, most recent first. The owner can remove a suggestion. Existing invites seed the list.
- When the todo has description history, the share form warns that the recipient will be able to see it, including deleted text. History visibility itself does not change.

Out of scope: resending an invitation, emailing link-mode shares, suggestions from Google contacts (see `add-google-contacts`), and restricting what history a recipient sees.

## Capabilities

### New Capabilities
- `invite-emails`: delivering a share invitation to the invited address by email, including its content, failure behavior and sending limit.
- `recipient-suggestions`: remembering the addresses a user has invited and suggesting them when they share again.

### Modified Capabilities
- `todo-sharing`: adds a warning about description history before a share is created. No existing requirement changes.

## Impact

- `src/app/_components/share-panel.tsx`, `todo-item.tsx`, `createShare` in `src/app/actions.ts`, the todo list query.
- The SMTP transport in `src/lib/notifications/send.ts` becomes shared with invitation sending.
- New migration: remembered addresses, and a record of invitation emails for the limit.
- No new dependencies or environment variables. Uses the existing `SMTP_URL`, `MAIL_FROM` and `APP_URL`.
