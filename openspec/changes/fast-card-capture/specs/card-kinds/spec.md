# Spec Delta

## MODIFIED Requirements

### Requirement: Creating a todo or a note
The control for creating a card on the board, and the row for adding a card inside another, SHALL offer a todo and a note. Choosing one SHALL open a draft card of that kind: a note's draft has a title and a description and no due date. The draft on the board SHALL offer three ways to stick it: to stay on the board, to write another, and to open the new card. Its controls, cancel included, SHALL be drawn icons, each reachable by keyboard and named for screen readers and by tooltip.

#### Scenario: New note from the board
- **WHEN** a person chooses to add a note and commits a title
- **THEN** a note with that title is on the board, with no checkbox, and the board stays open

#### Scenario: New sub-item
- **WHEN** a person adds a card inside another and chooses note
- **THEN** a subnote is added to it

#### Scenario: Three ways to stick
- **WHEN** a person has a draft open on the board
- **THEN** its bottom row offers cancel, open once stuck, write another once stuck, and stick, as icons with tooltips and no visible text, and the draft no longer says what can be done once it is stuck

#### Scenario: Sharing and attaching on a new note
- **WHEN** a person has stuck a note with the open control
- **THEN** the note's screen is open and they can share it, attach files and add comments on it straight away

#### Scenario: Sharing and attaching afterwards
- **WHEN** a person has stuck a note to stay on the board and then opens it
- **THEN** they can share it, attach files and add comments on it as on any card
