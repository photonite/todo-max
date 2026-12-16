# Spec Delta

## ADDED Requirements

### Requirement: History warning before sharing
When a todo has description history, the system SHALL tell the owner, before they create a share of either mode, that the recipient will be able to see that history including text that was since deleted. No warning is shown for a todo without history.

#### Scenario: Todo with history
- **WHEN** the owner opens the share form for a todo whose description has been changed
- **THEN** the form warns that the recipient will see the description history, including deleted text

#### Scenario: Todo without history
- **WHEN** the owner opens the share form for a todo whose description has never been changed
- **THEN** no warning is shown
