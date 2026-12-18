## MODIFIED Requirements

### Requirement: Landing content
The sign-in page SHALL say what Papelito is for: personal boards of sticky notes and todos that can be shared with other people, including the optional use of Google contacts, alongside the sign-in button.

#### Scenario: First visit
- **WHEN** a signed-out visitor opens the app
- **THEN** they see a description of what it does and the Continue with Google button, without signing in

#### Scenario: Not described as a list
- **WHEN** a visitor reads the landing copy
- **THEN** it describes boards, notes and sharing, and does not describe the app only as a todo list

### Requirement: Site icon
The system SHALL provide its own icon, a sticky note without a checkmark, for browser tabs and for home-screen shortcuts.

#### Scenario: Browser tab
- **WHEN** a visitor opens any page
- **THEN** the tab shows the Papelito icon
