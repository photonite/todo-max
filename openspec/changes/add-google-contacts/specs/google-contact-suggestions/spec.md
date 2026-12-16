# Spec Delta

## Purpose

Lets a user who chooses to do so find the person they want to invite in their own Google contacts, without handing their address book to todo-max.

## ADDED Requirements

### Requirement: Contacts access is opt-in
The system SHALL request access to a user's Google contacts only after the user chooses to search them, and SHALL request read-only access to saved contacts and other contacts and nothing more. Signing in MUST NOT request contacts access.

#### Scenario: Before opting in
- **WHEN** a user signs in and shares todos without choosing to search their Google contacts
- **THEN** no contacts permission is requested and no request is made to the contacts service

#### Scenario: Opting in
- **WHEN** the user chooses "Search my Google contacts"
- **THEN** Google's consent prompt asks for read-only access to their contacts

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
Contact data and the Google access token MUST NOT be sent to or stored by the todo-max server or database. Only an address the user submits as an invite reaches the server.

#### Scenario: Searching
- **WHEN** the user searches their contacts and closes the share form without inviting anyone
- **THEN** no contact data or Google token has been sent to todo-max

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
