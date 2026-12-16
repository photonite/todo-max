# Design

## Context

- `add-invite-emails` provides a combobox whose suggestion source is separate from its UI.
- Sign-in goes through Supabase Auth with Google. Supabase does not keep a usable Google API token for later calls, and sign-in requests no contacts scopes.

## Goals / Non-Goals

**Goals:**
- Add contacts as a second suggestion source with no server-side component.

**Non-Goals:**
- Silent access across sessions. Re-prompting is accepted in exchange for holding no long-lived credential.

## Decisions

### Google Identity Services token model, in the browser
Load the GIS script on first use and request a short-lived access token for `contacts.readonly` and `contacts.other.readonly`, passing the signed-in user's email as the login hint. Keep the token in memory only.

Alternative: add the scopes to Supabase sign-in and store a refresh token server-side. Rejected: it asks every user for contacts at sign-in and makes the database hold keys to their address books.

### Query the People API per search
Call `people:searchContacts` and `otherContacts:search` with a debounced query and a minimal read mask (names, email addresses). Both endpoints document an empty-query warm-up request before searching; issue it when access is granted. Discard responses for superseded queries.

Alternative: download all connections once and filter locally. Rejected: it pulls the whole address book into the page to pick one address.

### Check both scopes were granted
Google's consent screen lets users grant scopes individually. Query only the sources that were granted, and treat neither as a decline.

### Gate on configuration
The option renders only when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set. The client ID is public; the client secret is not involved.

## Risks / Trade-offs

- [Sensitive scopes need verification for a public launch] → Works for test users meanwhile. Document the launch checklist: privacy policy, verified domain, consent screen review.
- [Popup blockers] → Request the token directly from the click handler, with the script already loaded by the time the option is clickable.
- [User picks a different Google account in the popup] → Harmless: they see that account's contacts, and only a chosen address leaves the browser.
- [Automated tests cannot complete Google consent] → Unit-test against a stubbed GIS and People API; verify the real flow manually.
