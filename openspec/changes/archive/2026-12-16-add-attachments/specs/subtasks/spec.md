# Spec Delta

## MODIFIED Requirements

### Requirement: Managing a subtask
A subtask's owner, and the owner of any todo above it, SHALL be able to delete it and manage who is invited to it. Other people on it MUST NOT, through the UI or directly. Everyone on it SHALL be able to rename it, set or clear its due date, edit its description, comment, assign it, and start, complete or reopen it.

#### Scenario: Creator renames
- **WHEN** Sam renames a subtask Sam added
- **THEN** the new title is shown in its parent and on the subtask

#### Scenario: Owner from further up
- **WHEN** Alaa owns the trip, Sam added "find a hotel" to it and Mia added "compare prices" under that
- **THEN** Alaa can rename and delete "compare prices"

#### Scenario: Another member
- **WHEN** Mia sends a request to delete Sam's "book flights"
- **THEN** the subtask is unchanged
