# Tasks

## 1. Schema and access rules

- [x] 1.1 Add the migration for `profiles` with its trigger, backfill and RLS; verify with database tests that new and existing users get a display name and unconnected users cannot read each other's profiles
- [x] 1.2 Add `todo_shares`, the extended status constraint and recipient select access on `todos`; verify with database tests for owner, accepted recipient, outsider and former recipient, and that a second active share is refused
- [x] 1.3 Add `description_version`, `todo_description_history` and the history trigger; verify with database tests that owner and recipient edits are recorded, unrelated updates are not, and history cannot be written directly or read by outsiders
- [x] 1.4 Confirm the existing tests in `supabase/tests/` still pass unmodified with `npm run test:db`

## 2. Database functions

- [x] 2.1 Add `get_share_preview`; verify with database tests for link and invite modes as `anon`, matching user, wrong user, and for accepted, revoked and unknown tokens
- [x] 2.2 Add `accept_share` and `revoke_share`; verify with database tests for owner self-accept, email mismatch, double accept, accepting a done todo, and the status after revoke
- [x] 2.3 Add `set_todo_status` and enforce allowed transitions for both roles, including direct owner updates; verify with database tests for every allowed transition and for rejected ones
- [x] 2.4 Add `set_todo_description` and the version check; verify with database tests for recipient edit, stale version, over-length text, and that a recipient cannot change title or due date or delete the todo

- [x] 2.5 Match invited Gmail addresses regardless of dots and the `googlemail.com` alias; verify with database tests, including that dots still matter on other domains

## 3. Share links and sign-in

- [x] 3.1 Add the `/s/[token]` page with its preview, accept, wrong-account and unavailable states; verify in the browser against local Supabase that each state shows only what the spec allows
- [x] 3.2 Add return-to-share handling to sign-in and the OAuth callback; verify with unit tests that only `/s/<token>` paths are honored and external or malformed values fall back to `/`
- [x] 3.3 Add share and revoke controls for owners, including mode choice, email validation and copy link; verify with action tests and in the browser

## 4. Working on a shared todo

- [x] 4.1 Include accepted todos in the list with owner or recipient labels, and show only the controls the viewer's role allows; verify with tests for both roles and that pins work on a shared todo
- [x] 4.2 Add start, done and reopen for both roles; verify with action tests and in the browser as two users, including that reopening from either side lands on `accepted`
- [x] 4.3 Add description editing for recipients and stale-save handling for both roles; verify in the browser with two sessions that the second save is refused and its draft is kept
- [x] 4.4 Add the description history view; verify it lists changes newest first with author and time
- [x] 4.5 Add live refresh through Supabase Realtime; verify with two browser sessions that a status change and a description edit appear without reloading

- [x] 4.6 Show description and due date on the accept screen for eligible signed-in users and add reject with confirmation; verify with database tests for both modes and ineligible callers, and in the browser

## 5. Integration

- [x] 5.1 Document sharing and how to test it locally with two accounts in the README; verify the documented steps work as written
- [x] 5.2 Run lint, `npm test`, `npm run test:db` and `npm run build`; verify all pass
- [x] 5.3 With two real Google accounts, share by link and by invite, accept, edit the description, complete, reopen from each side and revoke; verify both lists behave as specified
