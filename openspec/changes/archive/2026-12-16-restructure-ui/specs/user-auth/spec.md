# Spec Delta

## MODIFIED Requirements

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
- **WHEN** a sign-in request carries a return address outside todo-max
- **THEN** it is ignored and the user lands on their todo list
