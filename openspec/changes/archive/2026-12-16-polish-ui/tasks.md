# Tasks

## 1. Database

- [x] 1.1 Add the migration for `todos.color` and `todos.paper`; verify with database tests for defaults, rejected values, owner can change them, member cannot, and changing them creates no notification
- [x] 1.2 Add `profiles.avatar_url` with the allowlisting sync trigger and backfill; verify with database tests for a Google URL, another host, a lookalike host, no photo, and that an unconnected user cannot read it
- [x] 1.3 Add the completion record and `undo_complete`; verify with database tests for restoring `in_progress`, wrong actor, expired window, intervening change, removed member, retracted notifications and emails, no reopen notification, and `done` to `in_progress` still refused through `set_todo_status`

## 2. Theme

- [x] 2.1 Define the tokens for both modes, all six colors and four papers, and load the handwriting font; verify with a unit test that every text and background pair meets 4.5:1
- [x] 2.2 Add the System / Light / Dark switch to the account menu with the pre-paint script; verify in the browser that each mode applies, survives a reload, is dark on first paint, and works with storage blocked

## 3. Board and notes

- [x] 3.1 Render the list as a board of notes with stable tilt and pushpin; verify with a unit test for the tilt function and in the browser at 375px for two columns, no horizontal scroll and 44px completion controls
- [x] 3.2 Add the color and paper pickers with live preview to the create and edit forms; verify in the browser creating with and without choosing, and that an owner's change reaches a member without a reload
- [x] 3.3 Present an open todo as a lifted note, centered when wide and full screen when narrow; verify in the browser Escape, close control, scrim click, direct load of the URL and the "not available" screen
- [x] 3.4 Add drop-on, lift and cross-off animations and the Undo toast; verify in the browser that Undo restores an in-progress todo and that nothing moves under emulated reduced motion

## 4. People and clarity

- [x] 4.1 Add the avatar component to notes, the People section and the account button; verify in the browser with a photo, without one and with a photo URL that fails to load
- [x] 4.2 Add tooltips to icon-only controls; verify in the browser on hover and keyboard focus, and that a touch tap triggers the action at once
- [x] 4.3 Add status and invite-link helper text and the empty states for no todos, all done, no notifications and not available; verify each in the browser

## 5. Public pages

- [x] 5.1 Add the landing content and footer to the sign-in page, and restyle the share page to match; verify signed out in both color modes, and that accepting and rejecting an invite still work
- [x] 5.2 Add `/privacy` with the policy text drafted from the app's behavior and link it from the footers; verify it loads signed out and covers each point in the `public-pages` spec
- [x] 5.3 Add the sticky-note favicon and home-screen icon and remove the Next.js assets; verify the tab icon in the browser and that the build succeeds

## 6. Integration

- [x] 6.1 Update the README for the new UI; verify the documented walkthroughs work as written
- [x] 6.2 Run lint, unit tests, database tests and the build, and a browser pass over create, open, share, join, complete, undo, remove and sign out in both color modes; verify all pass
- [x] 6.3 Back up the local database and apply the migration to it; verify existing todos, members and notifications are otherwise unchanged and existing users have photos
- [ ] 6.4 Try it with real accounts, read the privacy policy and supply the contact address for it; verify it looks right or note what doesn't
