# Spec Delta

## MODIFIED Requirements

### Requirement: Complete and reopen a todo
The system SHALL let the owner move a todo between the statuses `open` and `done` while it has no recipient. Status changes for a todo with a recipient follow the `todo-sharing` capability.

#### Scenario: Reopen
- **WHEN** the owner reopens a `done` todo that has no recipient
- **THEN** its checkbox unchecks immediately, stays unchecked until the refreshed board or note commits (reverting if the save fails), and its status becomes `open`

### Requirement: Undo a completion
After a user marks a todo done, the system SHALL offer Undo for a few seconds. Undo SHALL return the todo to the status it had immediately before, including `in_progress`, and MUST be accepted only from the person who completed it, shortly after, and only while nothing else has changed its status.

#### Scenario: Visible feedback
- **WHEN** a user marks a note done on the board
- **THEN** the note is shown crossed out and Undo appears immediately before the save is confirmed; selecting Undo cancels an unsent save, queues an undo if the save is in flight, or undoes a confirmed save
