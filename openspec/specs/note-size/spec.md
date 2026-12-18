# note-size Specification

## Purpose
Lets each person choose how much room a todo's note takes on their own board.

## Requirements

### Requirement: Set a note's size
Anyone with access to a todo, including through a board, SHALL be able to make its note small, normal or large from the style control on its screen. A small note SHALL show only its checkbox and title, and a large note SHALL span two columns and show more of the description. Changes from a shared board SHALL affect the person's private size when shared styling is off and the board's shared size when it is on.

#### Scenario: A large note
- **WHEN** Lena makes "plan the trip" large while shared styling is off
- **THEN** its note spans two columns on Lena's board

#### Scenario: A small note
- **WHEN** Lena makes "book the hotel" small
- **THEN** its note shows only the checkbox and the title

#### Scenario: The other person
- **WHEN** Lena changes the size of a todo shared directly with Sam while shared styling is off
- **THEN** the note is unchanged on Sam's board

#### Scenario: Shared size
- **WHEN** a member changes a card's size on a shared board with shared styling enabled
- **THEN** every member sees that size on the shared board

#### Scenario: Personal size on a shared board
- **WHEN** a board-only member changes a card's size on a shared board while shared styling is off
- **THEN** their personal size changes without changing what other members see

#### Scenario: Personal size is restored
- **WHEN** shared styling is disabled
- **THEN** each member's personal size is active again

### Requirement: Choose a size while creating a note
The system SHALL let a user choose small, normal or large for a note while writing it, among its style choices, and the created note SHALL have that size. On a shared board with shared styling enabled the size SHALL be the board's for every member.

#### Scenario: A large new note
- **WHEN** Lena chooses large while writing a new note
- **THEN** the created note is large on her board

#### Scenario: On a shared board
- **WHEN** Sam chooses large while writing a new note on a shared board with shared styling enabled
- **THEN** every member sees the note large
