# Tasks

Requires `add-invite-emails` to be applied first.

## 1. Setup

- [x] 1.1 Add `NEXT_PUBLIC_GOOGLE_CLIENT_ID` to `.env.example` and document the Google Cloud steps (People API, scopes, JavaScript origins, test users, verification before launch) in the README; verify the local steps work as written

## 2. Contacts source

- [x] 2.1 Add the client module for requesting access and searching both sources; verify with unit tests against stubs for both scopes granted, one granted, denied, expired token, API error and superseded queries
- [x] 2.2 Merge contact results into the suggestions; verify with unit tests for remembered-first ordering and deduplication, including Gmail variants

## 3. Share form

- [x] 3.1 Add the "Search my Google contacts" option and show names with contact results; verify in the browser with stubbed Google responses that it is hidden when unconfigured, makes no Google request before it is clicked, and keeps the typed address after a decline
- [x] 3.2 Open the dropdown according to the states in design.md, with search-as-you-type once connected and remove controls only on remembered addresses; verify in the browser with stubbed Google responses, including text that matches no past invite, a user with no past invites, a search with no results, and reaching the search option by keyboard without submitting the form
- [x] 3.3 Verify no contact data or token reaches the server: inspect requests to todo-max in a browser test that searches, then cancels, then searches and invites

## 4. Integration

- [x] 4.1 Run lint, unit tests and the build, and rerun the sharing flows end to end; verify all pass
- [x] 4.2 With a real Google test-user account, grant access, find a saved contact and an emailed-but-unsaved contact, and invite one; verify both sources appear
