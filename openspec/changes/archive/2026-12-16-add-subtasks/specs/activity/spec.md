# Spec Delta

## ADDED Requirements

### Requirement: Subtasks are recorded on the parent
The system SHALL record in a todo's activity when a direct subtask is added to it, marked done, reopened or deleted, with the person responsible and the subtask's title at the time. Comments, edits and invites on a subtask SHALL appear only in the subtask's own activity.

#### Scenario: Added
- **WHEN** Sam adds "book flights" to "trip to Rome"
- **THEN** the trip's activity says Sam added "book flights"

#### Scenario: Finished
- **WHEN** Mia ticks "book flights"
- **THEN** the trip's activity says Mia finished "book flights"

#### Scenario: Deleted
- **WHEN** Alaa deletes "book flights"
- **THEN** the trip's activity still says Alaa deleted "book flights"

#### Scenario: Discussion stays inside
- **WHEN** Sam comments on "book flights"
- **THEN** nothing is added to the trip's timeline
