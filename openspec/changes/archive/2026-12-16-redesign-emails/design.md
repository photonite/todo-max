# Design

## Context

- Notification emails are rendered by `renderEmail` from rows returned by `claim_due_emails` (service role, cron). That function already re-checks at send time that the recipient is on the todo.
- Invitation emails are sent inline in the sender's request, with data from `claim_invite_email`, which any signed-in user can call directly.
- Links today are `/t/<id>` and `/s/<token>`. `safeReturnPath` rejects any query string, so an action would currently be lost across sign-in.

## Goals / Non-Goals

**Goals:** one shared template for all seven emails; no new way to change data; no new way to learn who has an account.

**Non-Goals:** a template editor, localisation, pixel parity across mail clients, user photos in emails.

## Decisions

### Hand-written table HTML in one module
`src/lib/email/` holds a layout function (header, note, sections, buttons, footer) and one small function per kind that returns its content. Inline styles and tables, since that is what Gmail and Outlook render. Alternative: React Email or MJML, rejected as a dependency and build step for seven templates.

### Details are read at send time
`claim_due_emails` returns a `details` object for rows it is about to send: color, description, due date, parent title, up to 5 subtasks plus the total, and for comments the latest 3 existing comments by others since the notification was created. Reading after the existing drop checks means content is current and only goes to someone still on the todo. Nothing is copied into `notifications`. Truncation: description 400 characters, a comment 280, a title 120.

### The account lookup is service-role only
Returning `has_account` from `claim_invite_email` would let any signed-in user test whether an address is registered. Instead, a separate function is executable by the service role only and is called from the server after the claim succeeded, with the claimed invite's id. Its result picks the template and goes nowhere else. If the key is missing or the lookup fails, the introduction version is sent, which reads fine for either. Alternative: one template for everybody, rejected because existing users would be pitched the app on every invite.

`claim_invite_email` itself additionally returns the title, and the assigned todo's title if the invite has a row in `todo_invite_assignees`. Both belong to a todo the caller manages.

### Actions are an allowlisted query parameter
`/t/<id>?do=reopen|start|done|reply|share` and `/s/<token>?do=decline`. The page reads the value and opens the matching confirmation, focus or panel only if it applies to the current state; the confirm button calls the existing server action. `safeReturnPath` is extended to accept exactly these values and nothing else. Alternative: signed one-click links that act on GET, rejected because mail scanners open links.

### Illustrations are inline CID attachments
Three PNGs (note passed over, pinned note, ticked note), drawn as SVG for this app, rasterised once at 2x and kept as base64 in a TypeScript module so no file tracing is needed in the build. Attached with a content id by nodemailer. Alternatives: hosted images (broken until deployed, and a request to our server per open), SVG (Gmail doesn't render it).

### User text is escaped and de-linked
Everything user-written goes through `escapeHtml`, and web addresses get a zero-width break so clients don't auto-link them. This matters most for the invitation, where a sender-chosen title now reaches an address that hasn't opted in.

## Risks / Trade-offs

- A mistyped invite address sees the todo's title → accepted by the product owner; kept out of the subject, and nothing beyond the title is included.
- Description and comment text now sit in inboxes and stay there after deletion or removal from the todo → only sent to people on the todo at send time; privacy page says so.
- Invite emails can carry sender-chosen text to strangers (spam) → existing 20 per day limit, title shortened and de-linked.
- The secret key is used during a user request for the first time → confined to one function that takes a claimed invite id and returns a boolean.

## Migration Plan

One migration replacing the two claim functions and adding the lookup. The new columns are additive to what the sender reads. Back up the local database before applying. Rollback is restoring the previous function definitions and code.
