# Spec Delta

## ADDED Requirements

### Requirement: A new note keeps its look on a shared board
The system SHALL give a note made on a shared board the frame it was made with. When shared styling is enabled on the board, that frame SHALL be the board's for every member; otherwise it SHALL be the maker's own.

#### Scenario: Shared styling on
- **WHEN** Sam writes a new note on a shared board with shared styling enabled and chooses the stars frame
- **THEN** every member sees the note with the stars frame

#### Scenario: Shared styling off
- **WHEN** Sam does the same on a shared board with shared styling off
- **THEN** only Sam sees the frame
