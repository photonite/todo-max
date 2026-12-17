# Tasks

## 1. Template

- [x] 1.1 Shared email layout: sticky note, color, buttons, footer, plain-text part, escaping and de-linking; verify with unit tests including markup and a URL in a title
- [x] 1.2 Draw the three illustrations and embed them as CID attachments; verify they show in Mailpit with no network requests from the message

## 2. Notification emails

- [x] 2.1 Migration: `claim_due_emails` returns `details`; verify with pgTAP for color, description, subtasks, latest three comments, a deleted comment, and no row for someone who left
- [x] 2.2 Render the six notification emails with their content, illustration and action links, and pass attachments through the sender; verify with a unit test per kind, both parts

## 3. Invitation email

- [x] 3.1 Migration: `claim_invite_email` returns the title and any assigned title; add the service-role-only account lookup; verify with pgTAP, including that `anon` and `authenticated` cannot execute the lookup
- [x] 3.2 Render the new-person, existing-user and assigned versions, subject without the title; verify with unit tests, including fallback when the lookup fails and that the outcome returned to the sender is the same for both

## 4. Actions

- [x] 4.1 Allow the listed `?do=` values through the sign-in return path; verify with unit tests for each value and for rejected values
- [x] 4.2 Todo screen opens with reopen, start or done awaiting confirmation, the comment box focused, or the share panel open, and does nothing when the step no longer applies; verify in a browser run, including signed out first
- [x] 4.3 Share page opens on the decline confirmation for `?do=decline`; verify in a browser run that the invite is unchanged until confirmed

## 5. Integration

- [x] 5.1 Privacy page: what invitation and notification emails contain; verify `/privacy` says both
- [x] 5.2 Back up the local database and apply the migration; verify existing data is unchanged
- [x] 5.3 Deliver every email to Mailpit and view each at desktop and 320px; verify layout, illustration and links
- [x] 5.4 Run lint, type check, unit tests, database tests, the build and all browser suites once at the end, updating assertions on old email content; verify all pass

## 6. Sharing and assigning

- [x] 6.1 One address field in the people panel with an option to assign, and the same suggestions on a subtask's assign list; verify in the subtasks browser run
