# user-auth Specification

## Purpose

Identifies the people using todo-max through their Google account, so that todos have a known owner and access can be controlled.

## Requirements

### Requirement: Sign in with Google
The system SHALL let a visitor sign in with a Google account and SHALL NOT offer any other sign-in method or guest access.

#### Scenario: First sign-in
- **WHEN** a visitor completes Google sign-in for the first time
- **THEN** a user account is created and they land on their todo list

#### Scenario: Returning sign-in
- **WHEN** an existing user completes Google sign-in
- **THEN** they are signed in to the same account and see their existing todos

#### Scenario: Cancelled or failed sign-in
- **WHEN** the visitor cancels at Google or the provider returns an error
- **THEN** they return to the sign-in page, remain signed out, and see a message that lets them retry

### Requirement: Protected pages
The system SHALL require a valid session for every page and operation that reads or changes todos.

#### Scenario: Signed-out visitor
- **WHEN** a signed-out visitor opens the todo list
- **THEN** they are sent to the sign-in page and no todo data is returned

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
