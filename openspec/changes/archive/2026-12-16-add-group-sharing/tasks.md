# Tasks

## 1. Data model and access

- [x] 1.1 Add the migration for `todo_members`, `todo_invites` and `todo_links` with grants and RLS; verify with database tests for what owner, member, co-member, removed member, left member, pending invitee and outsider can read and write, including invited addresses and profiles
- [x] 1.2 Replace the sharing functions with join, reject, preview, remove, leave and replace-link; verify with database tests for several joins on one link, link off, link replaced, removed person refused then invited back, leave and rejoin, and concurrent join and last-member leave
- [x] 1.3 Update the status guard and status/description functions for members; verify with database tests for any member starting, anyone involved completing and reopening, the owner unable to start, and the last member going resetting to `open`
- [x] 1.4 Add the data migration from `todo_shares`; verify on a temporary database seeded with every old share state that each lands as designed and that pending URLs still work

## 2. Notifications and emails

- [x] 2.1 Fan out the notification triggers and add the join and leave notifications; verify with database tests for every scenario in the notifications delta, with three people
- [x] 2.2 Update email claiming for membership and event-scoped staleness; verify with database tests including an unrelated later event not cancelling a "done" email
- [x] 2.3 Move invite-email claiming and the remembered-addresses trigger to `todo_invites`; verify the existing invite-email and suggestion database tests pass against invites, plus the limit being reached partway through several addresses

## 3. App

- [x] 3.1 Update server actions and the list query for members, invites and links; verify with action tests, including per-address email outcomes and signed-out callers
- [x] 3.2 Replace the share panel with the People screen: members with remove, pending and declined invites with withdraw, multi-address entry using the existing suggestions and contacts, the link control and the history warning; verify in the browser as the owner
- [x] 3.3 Show members on the todo, add Leave for members, and label the list; verify in the browser with an owner and two members
- [x] 3.4 Update the share page for reusable links and add notification copy for joined and left; verify in the browser: joining through a link someone else already used, and a dead link
- [x] 3.5 Subscribe live updates to membership changes; verify in the browser that a join appears for the owner and a removal clears the todo for that member, without a reload
- [x] 3.6 Update the sharing sections of the README; verify the documented local walkthrough works as written

## 4. Integration

- [x] 4.1 Run lint, unit tests, database tests and the build, and run a three-user browser flow covering invite, link join, start, done, reopen, remove and leave; verify all pass
- [x] 4.2 Back up the local database and apply the migration to it; verify existing todos are unchanged and existing shares appear as members or invites
- [x] 4.3 Try it with real accounts: one invite by email and one join by link on the same todo; verify both people see the todo and each other's names

## Workflow follow-up

- When archiving, update the Purpose of the `todo-sharing` main spec, which says "one other signed-in person". A delta cannot change an existing Purpose.
