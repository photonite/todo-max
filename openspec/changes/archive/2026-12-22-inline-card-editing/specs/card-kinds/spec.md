# Spec Delta

## MODIFIED Requirements

### Requirement: Creating a todo or a note
The control for creating a card on the board, and the row for adding a card inside another, SHALL offer a todo and a note. Choosing one SHALL open a draft card of that kind: a note's draft has a title and a description and no due date.

#### Scenario: New note from the board
- **WHEN** a person chooses to add a note and commits a title
- **THEN** a note with that title is on the board, with no checkbox

#### Scenario: New sub-item
- **WHEN** a person adds a card inside another and chooses note
- **THEN** a subnote is added to it

#### Scenario: Sharing and attaching on a new note
- **WHEN** a person has committed a note's title in its draft
- **THEN** they can share it, attach files and add comments on it straight away
