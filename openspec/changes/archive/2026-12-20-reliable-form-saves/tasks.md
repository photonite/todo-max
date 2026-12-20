# Tasks

## 0. Independent mutation transport

- [x] 0.0 Remove the unfinished generation-cookie implementation and adapt its tests; verify existing cookie sessions, sign-in, invitation flows, and ordinary session refresh still work.
- [x] 0.1 Extract affected mutations into shared server-side logic and add narrowly scoped independent POST endpoints. Use verified bearer tokens and no cookies for tracked saves, retain Server Actions for progressive enhancement, and preserve the existing account-transition authentication flow; verify equivalent validation, authorization, results, and redirects.
- [x] 0.2 Protect mutation endpoints against cross-origin requests and preserve each flow's authentication and resource permissions; verify missing or expired tokens, unauthenticated, unauthorized, malformed, and cross-origin requests cannot mutate data, and tracked save responses never set cookies on success or error.
- [x] 0.3 Return navigation destinations as data for tracked operations and navigate only when the initiating form is still active; show an unavailable-board screen at inaccessible board URLs instead of redirecting, and verify a delayed board leave and other completions after departure cannot redirect the user.

## 1. Operation lifetime and feedback

- [x] 1.1 Add an account-scoped operation owner that survives in-app navigation, tracks independent pending and settled outcomes, and keeps recovery snapshots in memory; verify unit tests cover simultaneous operations, unmounting, success, failure, cleanup, and unavailable tokens, a stalled request does not block another save, and queued work is not sent under another account.
- [x] 1.2 Add localized, accessible pending and failure feedback that remains reachable after leaving, with draft recovery and explicit discard; verify tests cover multiple operations, recovered values, and no automatic resubmission.
- [x] 1.3 Handle unknown outcomes without claiming success or automatically retrying, and prevent completed background work from unexpectedly redirecting the user; verify delayed and uncertain-result tests.

## 2. Leaving and account boundaries

- [x] 2.1 Connect sheet close, cancel, Escape, backdrop and in-app navigation to a pending-work confirmation, coordinating with existing unsaved-draft guards; verify stay, confirmed leave, and mixed draft/pending cases.
- [x] 2.2 Warn and confirm before sign-out or account switching with pending work, clearing the former account's state after confirmation; verify both choices, cross-account isolation, and that confirmed sign-out proceeds during a stalled save. Verify delayed tracked save responses cannot change the current account.

## 3. Explicit form submissions

- [x] 3.1 Integrate new and edited note forms with snapshotting, form-local pending locks, feedback, and recovery of all fields and appearance; verify success and failure both before and after leaving, including validation and duplicate-submit cases.
- [x] 3.2 Integrate Add Board and board sharing forms with the same pending, dismissal, and recovery behavior; verify board draft values and pending invitations survive confirmed departure, generated links are not retained after the form closes, undelivered links are reported with withdrawal and recreation guidance, and unknown outcomes are not retried automatically.
- [x] 3.3 Integrate comment, subtask, people, assignment, and attachment forms with form-local pending locks and recovery where they hold drafts; verify representative delayed success and failure cases for each flow, and apply the same invitation-link handling as board sharing.
- [x] 3.4 Cover remaining data-changing form actions, including invitation responses and account-related forms, without retaining credentials; verify pending actions cannot conflict or submit twice and failures remain visible when applicable.

## 4. Automatic saves and integration

- [x] 4.1 Track automatic board name and style saves without disabling editing, order writes per entity and setting, and surface pending and failure states; verify rapid choices, delayed responses, failure recovery, and leaving during a save.
- [x] 4.2 Apply the same automatic-save guarantees to other in-scope form editors, if present, and verify pending choices remain responsive and latest choices win.
- [x] 4.3 Run the affected browser tests and existing unsaved-navigation, board, sharing, and note tests; verify localization, keyboard dismissal, mobile layout, and status announcements.
- [x] 4.4 Run the project's relevant type-check, lint, and documentation checks; verify the new behavior is documented wherever existing user-facing form behavior is described.
