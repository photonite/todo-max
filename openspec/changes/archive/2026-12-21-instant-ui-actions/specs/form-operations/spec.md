# Spec Delta

## MODIFIED Requirements

### Requirement: Automatic saves remain responsive
While an automatic save is pending, the system SHALL show a saving indication and keep its editable controls usable. Later choices by the same person for the same setting SHALL NOT be overwritten by earlier automatic saves.

#### Scenario: Instant note and assignment actions
- **WHEN** a person pins, starts, changes kind, moves boards, toggles assignments, removes an email suggestion, or opens notifications
- **THEN** the UI reflects the change immediately without disabling the control while saving in the background, and reverts cleanly if the newest save fails
