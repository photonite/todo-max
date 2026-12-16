# Spec Delta

## ADDED Requirements

### Requirement: Undone completions
When a completion is undone, the system SHALL remove the notifications that completion created, cancel any email it scheduled that has not been sent, and MUST NOT create a "reopened" notification or email.

#### Scenario: Member undoes
- **WHEN** Sam marks a shared todo done and undoes it
- **THEN** "Sam finished" is no longer in anyone's notification list, the owner is sent no email, and nobody is told it was reopened

#### Scenario: Owner undoes
- **WHEN** the owner marks a shared todo done and undoes it
- **THEN** no member receives a "reopened" email

#### Scenario: Earlier notifications
- **WHEN** a completion is undone on a todo that has older notifications
- **THEN** the older notifications are unaffected

## MODIFIED Requirements

### Requirement: Description edits are silent
The system MUST NOT create a notification when anyone edits a todo's description, title, due date, color or paper.

#### Scenario: Description edited
- **WHEN** a member changes the description of a shared todo
- **THEN** no notification is created for anyone

#### Scenario: Look changed
- **WHEN** the owner changes the color or paper of a shared todo
- **THEN** no notification is created for anyone
