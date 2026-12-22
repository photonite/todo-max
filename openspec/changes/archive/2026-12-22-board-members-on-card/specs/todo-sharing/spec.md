## MODIFIED Requirements

### Requirement: Board-derived todo access
A current member of a shared board SHALL have the same card actions as a direct todo member for cards on that board, as defined by `Member permissions` and `Group progress`, and SHALL be shown among the people on those cards. Board-derived access SHALL NOT create or change direct todo membership, or make board members recipients of per-todo notifications. Joining or leaving a board SHALL NOT change a todo's status, activity or direct members.

#### Scenario: Board member acts on a card
- **WHEN** a board member changes a card's status or editable content through the board
- **THEN** the action is allowed under the same rules as for a direct todo member

#### Scenario: Board member is not a todo collaborator
- **WHEN** a todo owner or direct member views the people on a todo that is on a shared board
- **THEN** the board's members are listed with the owner and direct members, and none of them has become a direct todo member

#### Scenario: Board membership changes
- **WHEN** a person joins or leaves a board that contains a todo
- **THEN** the todo's status, activity and direct todo memberships remain unchanged

#### Scenario: Board member is not a notification recipient
- **WHEN** a per-todo notification is sent for a card on a shared board
- **THEN** a person receives it only if they independently qualify as a notification recipient, not solely because they belong to the board

#### Scenario: Board access is revoked
- **WHEN** a person's board membership ends and they have no ownership or direct todo-sharing access to a card on that board
- **THEN** board-derived access to the card ends and they are no longer shown among its people

#### Scenario: Other access remains
- **WHEN** a person's board membership ends but they own the card or remain a direct todo member
- **THEN** their independent access remains and they stay among its people

### Requirement: People on the note
The system SHALL show everyone on a todo as a stack of their photos on its note, each named on hover and focus. Everyone on a todo is its owner, its direct members, and the members of the shared boards it or a todo above it is on. Selecting a photo SHALL open the people details inline on the note, and the owner SHALL also have a share control next to the photos that opens them.

#### Scenario: Owner opens sharing
- **WHEN** the owner selects the share control or any photo
- **THEN** the note shows the members, the invites, the email invite form and the invite link controls inline

#### Scenario: Member opens the details
- **WHEN** a member selects a photo
- **THEN** the note lists the names of everyone on the todo and who owns it, with no invite or removal controls, and no share control is offered

#### Scenario: Closing
- **WHEN** the details are open and the user presses Escape outside a text field
- **THEN** the details close and the note stays open

#### Scenario: A person on it through a board
- **WHEN** Ana is on a todo only because she is a member of the shared board it is on
- **THEN** her photo is among the people on the note, and the owner has no remove control for her

#### Scenario: Both direct and on the board
- **WHEN** Mia is a direct member of a todo and also a member of the shared board it is on
- **THEN** she is shown once, as a direct member, and keeps being shown if she leaves the board

#### Scenario: Moved off the shared board
- **WHEN** a todo is removed from a shared board, or moved to a board that is not shared
- **THEN** the people on it are its owner and direct members again, as before it was on that board

#### Scenario: On two shared boards
- **WHEN** a todo is on two shared boards
- **THEN** the members of both are among its people, each shown once

#### Scenario: A subtask
- **WHEN** a subtask's parent is on a shared board
- **THEN** that board's members are among the subtask's people

#### Scenario: Personal boards add no one
- **WHEN** a todo is on a person's personal board
- **THEN** that board adds no one to its people

## ADDED Requirements

### Requirement: People through a board are named and kept current
Everyone shown among the people on a todo SHALL be named, with their photo, to everyone who can see that todo, including a direct member who is not on the todo's board, without giving that person any sight of the board. A change to who is on a todo through a board SHALL reach everyone who can see the todo, whether or not they are on the board, without notifying them.

#### Scenario: Named outside the board
- **WHEN** a direct member who is not on a shared board opens a todo that is on it
- **THEN** the board's members are shown by name and photo, and the board itself is not visible to that person

#### Scenario: Unrelated people
- **WHEN** someone is on neither the todo nor its board
- **THEN** they cannot read the board members' names or photos

#### Scenario: A change reaches everyone on the todo
- **WHEN** a member joins or leaves the board, or the todo is added to or taken off it
- **THEN** the people shown on that todo, including direct members outside the board and people reaching it through another board, see the updated list without reloading, and none of them is sent a notification
