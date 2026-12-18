# Spec Delta

## ADDED Requirements

### Requirement: Choose a size while creating a note
The system SHALL let a user choose small, normal or large for a note while writing it, among its style choices, and the created note SHALL have that size. On a shared board with shared styling enabled the size SHALL be the board's for every member.

#### Scenario: A large new note
- **WHEN** Lena chooses large while writing a new note
- **THEN** the created note is large on her board

#### Scenario: On a shared board
- **WHEN** Sam chooses large while writing a new note on a shared board with shared styling enabled
- **THEN** every member sees the note large
