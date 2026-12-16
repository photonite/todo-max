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

### The dropdown opens on state, not only on matches
The combobox built in `add-invite-emails` renders its list only when a remembered address matches, which would hide the search option exactly when it is needed. Derive what to show from the source state instead:

| Contacts access | Matches | Dropdown shows |
|---|---|---|
| not configured | none | closed (as today) |
| not configured | some | remembered addresses (as today) |
| not active | none | the search option alone |
| not active | some | remembered addresses, then the search option |
| active, searching | any | remembered matches so far, no "no match" message yet |
| active, done | some | remembered addresses, then contacts |
| active, done | none | "No contacts match" message |

Once a complete address is typed and nothing matches it, the dropdown closes so it doesn't cover the rest of the form.

The search option takes part in arrow-key navigation and Enter activates it without submitting the form. The message is not selectable. The remove control renders only for remembered addresses.

### Gate on configuration
The option renders only when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set. The client ID is public; the client secret is not involved.

## Risks / Trade-offs

- [Sensitive scopes need verification for a public launch] → Works for test users meanwhile. Document the launch checklist: privacy policy, verified domain, consent screen review.
- [Popup blockers] → Nothing is loaded from Google before the option is clicked, so the first popup opens after the script arrives and a strict browser may block it. Say so and let the user click again: the script is loaded by then and the popup opens directly.
- [User picks a different Google account in the popup] → Harmless: they see that account's contacts, and only a chosen address leaves the browser.
- [Automated tests cannot complete Google consent] → Unit-test against a stubbed GIS and People API; verify the real flow manually.
