# Proposal

## Why

Suggestions from past invites are empty the first time a user invites someone. Most people already have that person's address in their Google contacts or have emailed them from Gmail.

## What Changes

- The invite address field gets a "Search my Google contacts" option. Nothing is requested from Google until the user chooses it.
- Choosing it asks for read-only access to their saved contacts and their "other contacts" (people they have emailed but not saved), then shows matches in the same dropdown as past invites.
- Contacts are fetched by the browser directly from Google. They and the Google access token are never sent to or stored by todo-max; only an address the user invites reaches the server.
- Declining, or not having the feature configured, leaves sharing exactly as it is without it.
- Sign-in does not request any new permission.

Depends on `add-invite-emails`, which introduces the suggestions dropdown. Apply that first.

Out of scope: storing or syncing contacts, server-side Google tokens, contact photos, and completing Google's app verification (a launch step, documented here).

## Capabilities

### New Capabilities
- `google-contact-suggestions`: opt-in suggestions of invite addresses from the user's own Google contacts, including consent, data handling and failure behavior.

### Modified Capabilities

None.

## Impact

- The share panel's address combobox and a new client-side Google module.
- New external dependencies: Google Identity Services script and the Google People API.
- New public environment variable for the Google OAuth client ID.
- Google Cloud setup: enable the People API, add two sensitive scopes, register JavaScript origins. A public launch needs Google's OAuth app verification.
- No database changes.
