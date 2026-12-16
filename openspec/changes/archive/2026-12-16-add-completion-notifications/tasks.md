# Tasks

## 1. Recording notifications

- [x] 1.1 Add the migration for the `notifications` table with grants, RLS and Realtime publication; verify with database tests that users read and mark read only their own rows and cannot insert, delete or edit content
- [x] 1.2 Add the share triggers for accepted, invite declined and accepted-share revoked; verify with database tests, including no notification for a link rejection or for revoking a share nobody accepted
- [x] 1.3 Add the status trigger for start, done and reopen; verify with database tests for both actors, through `set_todo_status` and through a direct owner update, and that unshared todos and description edits create nothing
- [x] 1.4 Add the delete trigger; verify with database tests that the recipient is notified, the row survives the deletion with its title, and deleting a user account creates nothing
- [x] 1.5 Confirm all existing tests in `supabase/tests/` pass unmodified on an empty database

## 2. In-app

- [x] 2.1 Add the bell with unread count and the notification list, with copy for every kind; verify with unit tests for the copy and in the browser
- [x] 2.2 Mark notifications as read when the list is opened; verify with action tests and that the count stays correct after a reload
- [x] 2.3 Add the live toast through Realtime; verify in the browser with two users that it appears without a reload, including for a revoke and a deletion

## 3. Email

- [x] 3.1 Add `claim_due_emails` and the outcome functions, service role only; verify with database tests for not yet due, read, done then undone, flapping, revoked, deleted, the five-attempt limit, and that `anon` and `authenticated` cannot call them
- [x] 3.2 Add the email templates; verify with unit tests that each contains the actor, title and app link, escapes HTML in titles and names, and never contains the description
- [x] 3.3 Add the `POST /api/notifications/send` route with nodemailer; verify with tests that a missing or wrong secret is refused, an SMTP failure leaves the row retryable, and an unset `SMTP_URL` sends nothing
- [x] 3.4 Add the development interval in `src/instrumentation.ts`, expose the test inbox's SMTP port, and add the new variables to `.env.example`; verify that marking a todo done locally produces an email in the test inbox after the delay, and that two simultaneous calls to the route send it once

## 4. Integration

- [x] 4.1 Document notifications, the new variables and how to read test emails in the README, including what to change for Resend; verify the documented local steps work as written
- [x] 4.2 Run lint, `npm test`, database tests and `npm run build`; verify all pass
- [x] 4.3 With two real accounts, go through accept, start, done, reopen from each side, revoke and delete; verify each row of the event table in proposal.md, in the app and in the test inbox
