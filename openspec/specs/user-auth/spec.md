# user-auth Specification

## Purpose

Identifies the people using Papelito through their Google account, so that todos have a known owner and access can be controlled.

## Requirements

### Requirement: Sign in with Google
The system SHALL let a visitor sign in with a Google account and SHALL NOT offer any other sign-in method or guest access. A visitor who starts signing in from a share URL or a todo URL SHALL be returned to that URL.

#### Scenario: First sign-in
- **WHEN** a visitor completes Google sign-in for the first time
- **THEN** a user account is created and they land on their todo list

#### Scenario: Returning sign-in
- **WHEN** an existing user completes Google sign-in
- **THEN** they are signed in to the same account and see their existing todos

#### Scenario: Cancelled or failed sign-in
- **WHEN** the visitor cancels at Google or the provider returns an error
- **THEN** they return to the sign-in page, remain signed out, and see a message that lets them retry

#### Scenario: Sign-in from a share URL
- **WHEN** a visitor completes Google sign-in that they started from a share URL
- **THEN** they land back on that share URL, ready to accept

#### Scenario: Sign-in from a todo URL
- **WHEN** a signed-out visitor opens a todo URL, such as from a notification email, and completes Google sign-in
- **THEN** they land on that todo URL

#### Scenario: Untrusted return address
- **WHEN** a sign-in request carries a return address outside Papelito
- **THEN** it is ignored and the user lands on their todo list

### Requirement: Protected pages
The system SHALL require a valid session for every page and operation that reads or changes todos. The only exceptions are the limited, read-only preview of a share URL defined by the `todo-sharing` capability, and the server-to-server email sender defined by the `notifications` capability, which requires a shared secret and returns no todo data to its caller.

#### Scenario: Signed-out visitor
- **WHEN** a signed-out visitor opens the todo list
- **THEN** they are sent to the sign-in page and no todo data is returned

#### Scenario: Signed-out write
- **WHEN** a signed-out visitor tries to accept or change a shared todo
- **THEN** nothing changes

#### Scenario: Email sender without the secret
- **WHEN** the email sender is called without the correct secret
- **THEN** the request is refused, no email is sent and nothing is returned about any todo

### Requirement: Session persistence
The system SHALL keep a user signed in across page reloads until they sign out or their session is no longer valid.

#### Scenario: Reload
- **WHEN** a signed-in user reloads the page
- **THEN** they remain signed in

### Requirement: Sign out
The system SHALL let a signed-in user sign out.

#### Scenario: User signs out
- **WHEN** a signed-in user chooses to sign out
- **THEN** their session ends and protected pages require signing in again
