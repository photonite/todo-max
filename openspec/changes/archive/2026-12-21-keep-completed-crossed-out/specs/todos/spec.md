# Spec Delta

## MODIFIED Requirements

### Requirement: Complete and reopen a todo
The system SHALL let the owner move a todo between the statuses `open` and `done` while it has no recipient. Status changes for a todo with a recipient follow the `todo-sharing` capability.

#### Scenario: Mark as done
- **WHEN** the owner marks an `open` todo as done
- **THEN** its status becomes `done` and persists after reload

#### Scenario: Slow refresh after completion
- **WHEN** the user ticks a todo done and the board refresh takes longer than the save request
- **THEN** the todo stays checked and faded until the refreshed board commits (or immediately reverts if the save fails or Undo is clicked)

#### Scenario: Reopen
- **WHEN** the owner reopens a `done` todo that has no recipient
- **THEN** its status becomes `open`
