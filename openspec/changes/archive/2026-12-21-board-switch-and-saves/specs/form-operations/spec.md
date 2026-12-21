# Spec Delta

## MODIFIED Requirements

### Requirement: Confirm leaving pending work
When a person attempts to leave an in-app form or editor while its operation is pending, the system SHALL offer to stay or confirm leaving without waiting. The confirmation SHALL explain that the operation continues, and SHALL be drawn as a paper sticky note with the app's handwritten title and buttons (yellow for leaving an in-flight save, pink when discarding a draft).

#### Scenario: Stay with a pending save
- **WHEN** a person tries to close a saving form and chooses to stay
- **THEN** the form remains open and its operation continues

#### Scenario: Leave with a pending save
- **WHEN** a person tries to close a saving form and confirms leaving
- **THEN** the form closes or navigation continues without canceling the operation

#### Scenario: Alternate dismissal
- **WHEN** a person presses Escape, clicks a backdrop, or uses an in-app navigation control to leave a pending form
- **THEN** the same choice to stay or confirm leaving is offered
