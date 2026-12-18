# google-contact-suggestions Specification

## Purpose

Lets a user who chooses to do so find the person they want to invite in their own Google contacts, without handing their address book to Papelito.

## Requirements

### Requirement: Contacts access is opt-in
The system SHALL request access to a user's Google contacts only after the user chooses to search them, and SHALL request read-only access to saved contacts and other contacts and nothing more. Signing in MUST NOT request contacts access.

#### Scenario: Before opting in
- **WHEN** a user signs in and shares todos without choosing to search their Google contacts
- **THEN** no contacts permission is requested and no request is made to the contacts service

#### Scenario: Opting in
- **WHEN** the user chooses "Search my Google contacts"
- **THEN** Google's consent prompt asks for read-only access to their contacts

### Requirement: The search option is always reachable
While the feature is configured and contacts access is not active, the system SHALL show the option to search Google contacts whenever the invite address field's suggestions are open, including when no remembered address matches the typed text or the user has no remembered addresses.

#### Scenario: No past invite matches
- **WHEN** the user types `jo` and has never invited an address containing `jo`
- **THEN** the suggestions open with the "Search my Google contacts" option

#### Scenario: First-time user
- **WHEN** a user who has never invited anyone focuses the invite address field
- **THEN** the "Search my Google contacts" option is shown

#### Scenario: Past invites match
- **WHEN** the typed text matches remembered addresses
- **THEN** those addresses are shown with the option below them

### Requirement: Search as the user types
After access is granted and while it remains valid, the system SHALL search contacts as the user types, without a further click. When neither remembered addresses nor contacts match, it SHALL say so and leave the typed address usable.

#### Scenario: Typing while connected
- **WHEN** access is active and the user changes the text in the field
- **THEN** matching contacts appear and the search option is not shown

#### Scenario: Nothing matches
- **WHEN** access is active and a completed search finds no contact or remembered address
- **THEN** the suggestions say no contacts match, and the user can still invite the typed address

### Requirement: Contact results cannot be removed
The system MUST NOT offer a remove control on a suggestion that comes only from Google contacts. Remembered addresses keep theirs.

#### Scenario: Mixed results
- **WHEN** the suggestions contain a remembered address and a Google contact
- **THEN** only the remembered address has a remove control

### Requirement: Search Google contacts
Once access is granted, the system SHALL suggest email addresses from the user's saved and other contacts whose name or address matches the typed text, in the same list as remembered addresses. Remembered addresses come first, and an address found in several sources appears once.

#### Scenario: Match by name
- **WHEN** a user with a contact "Sam Smith" at `ss@work.com` types `sam`
- **THEN** `ss@work.com` is suggested with the name "Sam Smith"

#### Scenario: Emailed but never saved
- **WHEN** the matching person is only in the user's other contacts
- **THEN** their address is suggested

#### Scenario: Already invited before
- **WHEN** a matching contact's address is also a remembered address
- **THEN** it appears once, among the remembered addresses

### Requirement: Contacts stay in the browser
Contact data and the Google access token MUST NOT be sent to or stored by the Papelito server or database. Only an address the user submits as an invite reaches the server.

#### Scenario: Searching
- **WHEN** the user searches their contacts and closes the share form without inviting anyone
- **THEN** no contact data or Google token has been sent to Papelito

#### Scenario: Inviting a contact
- **WHEN** the user picks a contact and creates the invite
- **THEN** the server receives that email address as it would a typed one, and no other contact data

### Requirement: Sharing works without contacts
Contact search MUST NOT be required for sharing. If access is declined, expires or fails, or the feature is not configured, typing an address and remembered suggestions SHALL keep working.

#### Scenario: Declined
- **WHEN** the user dismisses or denies Google's consent prompt
- **THEN** the share form keeps what they typed and they can finish the invite

#### Scenario: Access expired
- **WHEN** previously granted access has expired
- **THEN** the search option is offered again and Google is contacted only if the user chooses it

#### Scenario: Not configured
- **WHEN** the installation has no Google client ID for this feature
- **THEN** the search option is not shown
