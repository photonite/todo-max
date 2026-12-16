# Spec Delta

## MODIFIED Requirements

### Requirement: Live updates
The system SHALL show changes to a shared todo's status, description and members to everyone involved without a manual reload.

#### Scenario: Owner is watching
- **WHEN** the owner has their list open and a member marks the todo as done
- **THEN** the owner's list shows `done` within a few seconds

#### Scenario: Another member is watching
- **WHEN** Mia has her list open and Sam marks their shared todo as done
- **THEN** Mia's list shows `done` within a few seconds

#### Scenario: Removed while watching
- **WHEN** a member has their list open and the owner removes them
- **THEN** the todo leaves their list within a few seconds

#### Scenario: Removed while viewing the todo
- **WHEN** a member has the todo's screen open and the owner removes them or deletes the todo
- **THEN** within a few seconds the screen is replaced by the "not available" screen
