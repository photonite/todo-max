# Spec Delta

## MODIFIED Requirements

### Requirement: Sort the board
The system SHALL let a user sort a board by newest, oldest, due date, title or custom. Newest SHALL be the default. Due-date sorting SHALL put the soonest date first and undated notes last; title sorting SHALL ignore case. Each user's sort choice SHALL be personal and remembered across devices, including when shared ordering is enabled.

#### Scenario: Soonest due date first
- **WHEN** a user sorts by due date
- **THEN** notes are shown soonest date first, and notes with no due date come last

#### Scenario: The sort is remembered
- **WHEN** a user sorts by title, closes the app and opens it again
- **THEN** their board is still sorted by title

#### Scenario: A person who never chose
- **WHEN** a user who never chose a sort opens their board
- **THEN** it is sorted newest first

#### Scenario: A member changes their sort
- **WHEN** a member changes the sort on a shared board with shared ordering enabled
- **THEN** only that member's sort choice changes

#### Scenario: My order on a shared board
- **WHEN** a member chooses My order on a board with shared ordering enabled
- **THEN** they see the shared custom order without changing another member's sort choice

## ADDED Requirements

### Requirement: Sorting by date with series and times
When a board is sorted by due date, a repeating card SHALL be placed by its current occurrence and an ended series as an undated card. On the same day, cards with a time SHALL come first, earliest moment first, and cards without a time after them.

#### Scenario: A series by its current occurrence
- **WHEN** a board sorted by due date has a todo due 10 March and a series first dated 1 January whose current occurrence is 7 March
- **THEN** the series comes before the todo

#### Scenario: Times on one day
- **WHEN** three cards are on the same day, one at 15:00, one at 09:00 and one with no time
- **THEN** the 09:00 card comes first, then the 15:00 card, then the one with no time
