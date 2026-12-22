# Spec Delta

## MODIFIED Requirements

### Requirement: Complete and reopen a todo
The system SHALL let the owner move a todo between the statuses `open` and `done` while it has no recipient. Status changes for a todo with a recipient follow the `todo-sharing` capability.

#### Scenario: Rapid toggle without server churn
- **WHEN** a user checks and immediately unchecks a todo (or unchecks and re-checks a done todo) within the short debounce window
- **THEN** the checkbox updates immediately on every click and no network request or activity entry is created
