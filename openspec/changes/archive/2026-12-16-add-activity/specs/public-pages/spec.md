# Spec Delta

## MODIFIED Requirements

### Requirement: Privacy policy
The system SHALL serve a privacy policy at `/privacy` without requiring a session. It SHALL state what is stored, what other people on a todo can see, what is loaded from or requested from Google, and how long data is kept, consistent with how the app behaves.

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens `/privacy`
- **THEN** the policy is shown

#### Scenario: Non-obvious retention
- **WHEN** a reader looks for what happens to deleted text
- **THEN** the policy says that a todo's activity records who did what, keeps earlier titles and descriptions, and is visible to people who join later, that invited addresses are remembered, and that notifications keep a deleted todo's title

#### Scenario: Contacts
- **WHEN** a reader looks for what happens to their Google contacts
- **THEN** the policy says contacts are read in the browser only when they ask, and are not sent to or stored by todo-max

### Requirement: Footer
The sign-in page, the privacy page and the board SHALL have a footer linking to the privacy policy, at the bottom of the screen when the content is shorter than the screen and after the content otherwise.

#### Scenario: From the board
- **WHEN** a signed-in user follows the footer's privacy link
- **THEN** the privacy policy opens

#### Scenario: Short page
- **WHEN** a user with one todo opens their board on a tall screen
- **THEN** the footer is at the bottom of the screen
