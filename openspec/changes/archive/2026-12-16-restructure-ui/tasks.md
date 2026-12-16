# Tasks

## 1. List and todo screen

- [x] 1.1 Add the list layout and the `/t/[id]` route with a todo screen showing title, status, description, due date, people and history, and the "not available" screen; verify in the browser that a todo opens from the list, survives a reload, and that a deleted id, another user's id and a malformed id all show the same screen
- [x] 1.2 Reduce list rows to completion control, title, due date, status, pin marker and sharing label; verify in the browser that ticking a row completes or reopens it without opening the todo
- [x] 1.3 Move pin, Start, edit, delete and leave onto the todo screen by role, returning to the list after delete or leave; verify in the browser as an owner and as a member
- [x] 1.4 Group done todos into a collapsed "Done (n)" section; verify with unit tests for grouping and ordering including pinned done todos, and in the browser that completing and reopening moves a row between sections

## 2. Sheets and layouts

- [x] 2.1 Add the shared sheet component and move new-todo creation behind a `+` button; verify in the browser that a valid submit closes it, a validation failure keeps the draft, and Escape creates nothing
- [x] 2.2 Show members in the todo screen's People section and move invitations and the link control into a sheet; verify in the browser inviting an address, creating a link, removing a member and the history warning
- [x] 2.3 Implement the narrow full-screen layer and the wide side panel, and move email and Sign out into an account menu; verify at 375px for no horizontal scroll, 44px completion and add controls and restored scroll after going back, and at 1280px for the panel and switching todos
- [x] 2.4 Mark overdue dates; verify with unit tests for yesterday, today and done, and in the browser that the marking has a text label

## 3. Links into a todo

- [x] 3.1 Replace `claim_due_emails` with a version that returns `todo_id` and link notification emails to the todo; verify with database tests for the returned id and unchanged execute grants, and a unit test for the email link
- [x] 3.2 Make notifications in the bell open their todo; verify in the browser for an existing todo, a deleted one and one the reader was removed from
- [x] 3.3 Allow `/t/<uuid>` as a sign-in return path and redirect signed-out todo requests through it; verify with unit tests for accepted and rejected paths, and in the browser that signing in from a todo link lands on that todo

## 4. Integration

- [x] 4.1 Verify with an owner and a member in the browser that a member viewing a todo sees "not available" within a few seconds of being removed, and that a description draft and an invite draft survive a live refresh
- [x] 4.2 Update the README walkthroughs for the new screens; verify the documented steps work as written
- [x] 4.3 Run lint, unit tests, database tests and the build; verify all pass
- [x] 4.4 Back up the local database and apply the migration to it; verify existing todos, members and notifications are unchanged
- [x] 4.5 Try it with real accounts in Chrome's device toolbar and at desktop width, including opening a todo from a notification email in the local inbox; verify it feels right or note what doesn't

## Workflow follow-up

- Explore `polish-ui` after this change is archived.
