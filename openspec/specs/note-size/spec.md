# note-size Specification

## Purpose
Lets each person choose how much room a todo's note takes on their own board.

## Requirements

### Requirement: Set a note's size
Anyone on a todo SHALL be able to make its note small, normal or large from the style control on its screen. A small note SHALL show only its checkbox and title, and a large note SHALL span two columns and show more of the description. The size MUST be visible only to the person who chose it.

#### Scenario: A large note
- **WHEN** Alaa makes "plan the trip" large
- **THEN** its note spans two columns on Alaa's board

#### Scenario: A small note
- **WHEN** Alaa makes "book the hotel" small
- **THEN** its note shows only the checkbox and the title

#### Scenario: The other person
- **WHEN** Alaa changes the size of a todo shared with Sam
- **THEN** the note is unchanged on Sam's board
