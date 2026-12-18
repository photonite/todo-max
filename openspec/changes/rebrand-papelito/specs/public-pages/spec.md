## MODIFIED Requirements

### Requirement: Landing content
The sign-in page SHALL say what Papelito is for: personal boards of sticky notes and todos that can be shared with other people, including the optional use of Google contacts, alongside the sign-in button.

#### Scenario: First visit
- **WHEN** a signed-out visitor opens the app
- **THEN** they see a description of what it does and the Continue with Google button, without signing in

#### Scenario: A sample board
- **WHEN** a visitor reads the sign-in page
- **THEN** it shows a sample board with cards and people tags drawn by the app's own components, so the picture cannot drift from the real board, and it cannot be interacted with

#### Scenario: Not described as a list
- **WHEN** a visitor reads the landing copy
- **THEN** it describes boards, notes and sharing, and does not describe the app only as a todo list

### Requirement: Site icon
The system SHALL provide its own icon, a sticky note without a checkmark, for browser tabs and for home-screen shortcuts.

#### Scenario: Browser tab
- **WHEN** a visitor opens any page
- **THEN** the tab shows the Papelito icon

## ADDED Requirements

### Requirement: Visitor controls
The sign-in page and the invitation pages SHALL let a visitor who has not signed in choose the language and the color mode, and try the look of the sample board, without an account. These choices SHALL use the same language setting and color mode the app uses once signed in.

#### Scenario: Language links
- **WHEN** a visitor presses another language's name on the sign-in page
- **THEN** the page is shown in that language, in its reading direction, and the choice is kept for their next visit

#### Scenario: Color mode
- **WHEN** a visitor picks light or dark on the sign-in page or an invitation page
- **THEN** the page switches at once and keeps the choice

#### Scenario: Trying a board's look
- **WHEN** a visitor picks another surface or surface color under the sample board
- **THEN** the sample board is drawn with it, and nothing is saved

### Requirement: Invitation pages show what is known
An invitation page SHALL, once the visitor is signed in as someone the invitation lets in, say who shared and what: for a todo, who sent it and its title, description and due date; for a board, the board's name, its color and the owner's name and photo (an invitation does not record who sent it). Before that, for a visitor who is signed out or on the wrong account, it SHALL show nothing about the todo or the board.

#### Scenario: Todo invitation
- **WHEN** a signed-in visitor opens a valid todo invitation
- **THEN** the page names who sent it and shows the todo, then the description of the app

#### Scenario: Board invitation, allowed
- **WHEN** a signed-in visitor who may join opens a board invitation or link
- **THEN** the page says the owner shared a board with them, shows the board's name on a note in its color, and offers to join

#### Scenario: Board invitation, not yet allowed
- **WHEN** a signed-out visitor, or someone on the wrong account, opens a board invitation
- **THEN** the page shows no name of a board or of a person, only that it is an invitation and the description of the app
