# public-pages Specification

## Purpose

Tells someone who has not signed in what todo-max is and what it does with their data, which visitors need to decide whether to sign in and Google requires for app verification.

## Requirements

### Requirement: Landing content
The sign-in page SHALL say what todo-max does, including sharing todos with other people and the optional use of Google contacts, alongside the sign-in button.

#### Scenario: First visit
- **WHEN** a signed-out visitor opens the app
- **THEN** they see a description of what it does and the Continue with Google button, without signing in

### Requirement: Privacy policy
The system SHALL serve a privacy policy at `/privacy` without requiring a session. It SHALL state what is stored, what other people on a todo can see, what is loaded from or requested from Google, and how long data is kept, consistent with how the app behaves.

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens `/privacy`
- **THEN** the policy is shown

#### Scenario: Non-obvious retention
- **WHEN** a reader looks for what happens to deleted text
- **THEN** the policy says that description history keeps earlier text and is visible to people who join later, that invited addresses are remembered, and that notifications keep a deleted todo's title

#### Scenario: Contacts
- **WHEN** a reader looks for what happens to their Google contacts
- **THEN** the policy says contacts are read in the browser only when they ask, and are not sent to or stored by todo-max

### Requirement: Footer
The sign-in page, the privacy page and the board SHALL have a footer linking to the privacy policy.

#### Scenario: From the board
- **WHEN** a signed-in user follows the footer's privacy link
- **THEN** the privacy policy opens

### Requirement: Site icon
The system SHALL provide its own icon, a sticky note with a checkmark, for browser tabs and for home-screen shortcuts.

#### Scenario: Browser tab
- **WHEN** a visitor opens any page
- **THEN** the tab shows the todo-max icon
