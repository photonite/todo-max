# Spec Delta

## MODIFIED Requirements

### Requirement: Activity notifications
When a shared todo is started, marked done or reopened, the system SHALL give the owner and every current member except the actor an in-app notification naming the actor. It SHALL additionally schedule an email to the owner when a member marks it done, and to each member when the owner reopens it. No other activity schedules an email.

#### Scenario: A member starts it
- **WHEN** Sam starts a todo owned by Alice with members Sam and Mia
- **THEN** Alice and Mia each receive an in-app notification and no email

#### Scenario: A member finishes it
- **WHEN** Sam marks that todo done
- **THEN** Alice receives an in-app notification and an email is scheduled for her, and Mia receives an in-app notification only

#### Scenario: The owner finishes it
- **WHEN** Alice marks that todo done
- **THEN** Sam and Mia each receive an in-app notification and no email

#### Scenario: A member reopens it
- **WHEN** Mia reopens that todo
- **THEN** Alice and Sam each receive an in-app notification and no email

#### Scenario: The owner reopens it
- **WHEN** Alice reopens that todo
- **THEN** Sam and Mia each receive an in-app notification and an email is scheduled for each

## ADDED Requirements

### Requirement: Subtask notifications
When a subtask is added, the system SHALL give everyone on its parent except the person who added it an in-app notification. Marking a subtask done or reopening it SHALL notify everyone else on it in the app. Marking it done SHALL additionally schedule an email to the subtask's owner and to the owner of its direct parent, one per person and never to the actor. Adding and reopening schedule no email.

#### Scenario: A subtask is added
- **WHEN** Sam adds "book flights" to a todo owned by Alice with members Sam and Mia
- **THEN** Alice and Mia each receive an in-app notification naming Sam and "book flights", and no email

#### Scenario: A subtask is finished
- **WHEN** Sam marks "book flights" done
- **THEN** everyone else on it receives an in-app notification, and an email is scheduled for Alice, who owns the parent

#### Scenario: Someone else's subtask is finished
- **WHEN** Mia marks done a subtask that Sam added to Alice's todo
- **THEN** an email is scheduled for Sam and one for Alice, and none for Mia

#### Scenario: Creator owns the parent too
- **WHEN** Sam marks done a subtask that Alice added to her own todo
- **THEN** Alice is sent one email

#### Scenario: Unticked in time
- **WHEN** a subtask is marked done and reopened before the email is due
- **THEN** no email is sent

#### Scenario: Reopened
- **WHEN** anyone reopens a done subtask
- **THEN** no email is scheduled
