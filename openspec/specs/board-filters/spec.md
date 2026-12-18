# board-filters Specification

## Purpose
Lets a person narrow their board of todos to the ones they want to look at right now, by status, by owner and by who a todo is for.

## Requirements

### Requirement: Filter by status
The system SHALL let a user show only the todo cards that are to do, doing or done, or only cards that are notes, in any combination. To do covers open and accepted, doing covers in progress. Each choice SHALL show how many cards it matches. Done todos SHALL be hidden unless done is selected. A card that is a note has no status, so it matches only the Notes choice: with no choice selected every note is shown, and with a choice selected notes are hidden unless Notes is among them.

#### Scenario: Only what is in progress
- **WHEN** a user selects doing
- **THEN** only notes of todos that are in progress are shown

#### Scenario: Only done
- **WHEN** a user selects done
- **THEN** the done todos are shown

#### Scenario: By default
- **WHEN** a user opens their board with no filters on
- **THEN** done todos are not shown, there is no separate Done section, and the cards that are notes are shown

#### Scenario: Only the notes
- **WHEN** a user selects Notes
- **THEN** only the cards that are notes are shown

#### Scenario: A status hides notes
- **WHEN** a user selects to do
- **THEN** the cards that are notes are not shown

### Requirement: Filter by owner
The system SHALL let a user show only the notes of todos owned by the people they select, chosen by photo from the owners present on their board.

#### Scenario: Sam's todos
- **WHEN** a user selects Sam's photo in the owner filter
- **THEN** only notes of todos Sam owns are shown

### Requirement: Filter by who it is for
The system SHALL let a user show only the notes of todos assigned to the people they select, or assigned to nobody. A note matches a person if its todo or any subtask under it, at any depth, is assigned to that person.

#### Scenario: For me through a subtask
- **WHEN** "the wedding" is assigned to nobody, its subtask "book flights" is assigned to Lena, and Lena filters for themselves
- **THEN** "the wedding" is shown

#### Scenario: For nobody
- **WHEN** a user selects nobody
- **THEN** only notes with no assignee on the todo or anything under it are shown

### Requirement: Combining and clearing
Selections within one filter SHALL widen it and different filters SHALL narrow each other. While any filter is on, the system SHALL show one control that clears them all, and SHALL say so when nothing matches.

#### Scenario: Two filters
- **WHEN** a user selects doing and Sam as owner
- **THEN** only Sam's todos that are in progress are shown

#### Scenario: Two people
- **WHEN** a user selects Sam and Mia as owners
- **THEN** todos owned by either are shown

#### Scenario: Nothing matches
- **WHEN** no note matches the filters
- **THEN** the board says nothing matches and offers to clear the filters

### Requirement: Where filters live
The filters SHALL be in the board's header, before the notifications control, as icons that show their value once set. On a small screen they SHALL be behind one control that indicates when any is on. They SHALL last for the browser tab, including across opening a todo and reloading, and SHALL NOT affect anyone else.

#### Scenario: Back from a todo
- **WHEN** a user filters to doing, opens a note and goes back
- **THEN** the board is still filtered to doing

#### Scenario: On a phone
- **WHEN** a filter is on at 375 pixels wide
- **THEN** the header shows one filter control marked as active, and the page does not scroll horizontally

### Requirement: Notes packed like bricks
Notes on the board SHALL each sit directly under the one above, whatever the height of their neighbours, with room between them, and a later note MAY move up to fill a space a wider one left.

#### Scenario: A short note beside a tall one
- **WHEN** a short note is next to a tall one
- **THEN** the note below the short one starts under it, without waiting for the tall one to end
