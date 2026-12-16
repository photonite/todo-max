# Proposal

## Why

Two people can now work on one todo, but each only learns what the other did by opening the app and looking. The owner shouldn't have to keep checking whether it's finished, and a recipient who finished a todo won't come back to discover it was reopened.

## What Changes

- Notify the other person on a shared todo when something relevant happens. Nobody is notified of their own actions.

  | Event | Owner gets | Recipient gets |
  |---|---|---|
  | Recipient accepts | in-app | |
  | Invited person rejects | in-app + email | |
  | Someone rejects a link share | nothing | |
  | Recipient starts work | in-app | |
  | Recipient marks done | in-app + email | |
  | Recipient reopens | in-app | |
  | Owner marks done | | in-app |
  | Owner reopens | | in-app + email |
  | Owner revokes an accepted share | | in-app |
  | Owner deletes an accepted todo | | in-app |
  | Either person edits the description | nothing | nothing |

- Show notifications in the app: a toast as they arrive, and a bell with an unread count and a list.
- A notification keeps the todo's title as it was, so it stays readable after a revoke or a deletion.
- Emails wait about 30 seconds and are dropped if they are no longer true or were already read in the app.
- Locally, emails are delivered to Supabase's test inbox. Delivery goes over SMTP so a real provider (Resend) can be configured at deploy time.

Out of scope: a real email provider and sending domain, production scheduling of the sender, turning emails off or other preferences, push notifications, digests. Scoping description history to a single recipient is a separate change.

## Capabilities

### New Capabilities

- `notifications`: which events notify whom, reading notifications in the app, and delayed email delivery.

### Modified Capabilities

- `user-auth`: a narrow exception to session-protected operations for the server-to-server email sender.

## Impact

- Database: new notifications table, triggers on todos and shares, functions for the sender.
- App: bell, list and toast; a secret-protected sender endpoint.
- New dependency: an SMTP client. New server-only environment variables, including a Supabase secret key used only by the sender.
- Local config: expose the SMTP port of Supabase's test inbox.
