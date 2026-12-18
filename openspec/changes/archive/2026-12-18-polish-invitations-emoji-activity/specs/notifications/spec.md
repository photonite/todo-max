## ADDED Requirements

### Requirement: Respond to invitation notifications
The system SHALL offer eligible recipients clearly labeled actions to accept or decline pending board and todo invitations in their notifications. A todo decline SHALL require confirmation. Failure SHALL be communicated without falsely presenting a successful response.

#### Scenario: Accept an invitation
- **WHEN** an eligible recipient accepts an available invitation from its notification
- **THEN** they join the board or todo and the notification no longer offers the response actions

#### Scenario: Cancel todo rejection
- **WHEN** a recipient chooses to decline a todo invitation and cancels confirmation
- **THEN** the invitation remains available to accept or decline

#### Scenario: Failed response
- **WHEN** a response cannot be saved
- **THEN** the recipient sees an error and is not told that the response succeeded

#### Scenario: Settled or unauthorized invitation
- **WHEN** an account attempts to respond to an invitation it cannot accept or one that is no longer pending
- **THEN** it does not gain access or change the invitation
