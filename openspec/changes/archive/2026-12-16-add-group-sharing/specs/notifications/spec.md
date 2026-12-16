# Spec Delta

## REMOVED Requirements

### Requirement: Owner notifications
**Reason**: Events now go to everyone involved, not to a single counterpart.
**Migration**: Replaced by "Activity notifications" and "Membership notifications". Existing notifications are unaffected.

### Requirement: Recipient notifications
**Reason**: Events now go to everyone involved, not to a single counterpart.
**Migration**: Replaced by "Activity notifications" and "Membership notifications". Existing notifications are unaffected.

## ADDED Requirements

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

### Requirement: Membership notifications
The system SHALL notify in the app, without email, the owner and existing members when someone joins, the owner when a member leaves, a member when the owner removes them, and every member when the owner deletes the todo. A rejected email invite SHALL notify the owner in the app and by email.

#### Scenario: Someone joins
- **WHEN** Sam joins a todo owned by Alice that Mia is already a member of
- **THEN** Alice and Mia each receive an in-app notification naming Sam

#### Scenario: Someone leaves
- **WHEN** Sam leaves that todo
- **THEN** Alice receives an in-app notification and Mia receives nothing

#### Scenario: Someone is removed
- **WHEN** Alice removes Sam
- **THEN** Sam receives one in-app notification saying they no longer have access, and Mia receives nothing

#### Scenario: Deleted
- **WHEN** Alice deletes a todo with members Sam and Mia
- **THEN** Sam and Mia each receive one in-app notification saying it was deleted

#### Scenario: Invite rejected
- **WHEN** an invited person rejects their invite for the first time
- **THEN** the owner receives an in-app notification and an email is scheduled

#### Scenario: Link rejected
- **WHEN** a user rejects an invite link
- **THEN** no notification is created

#### Scenario: Pending invite withdrawn
- **WHEN** the owner withdraws an invite nobody has accepted
- **THEN** no notification is created

## MODIFIED Requirements

### Requirement: Never notify the actor
The system MUST NOT create a notification for the user whose action caused the event.

#### Scenario: Own action
- **WHEN** a user marks a shared todo as done
- **THEN** that user receives no notification about it

#### Scenario: Unshared todo
- **WHEN** a user completes, reopens or deletes a todo that has no members
- **THEN** no notification is created

### Requirement: Description edits are silent
The system MUST NOT create a notification when anyone edits a todo's description, title or due date.

#### Scenario: Description edited
- **WHEN** a member changes the description of a shared todo
- **THEN** no notification is created for anyone

### Requirement: Delayed email
The system SHALL send a scheduled notification email to the addressee's verified address no sooner than 30 seconds after the event. The email names the actor, the event and the todo's title, links to the app, and MUST NOT include the description.

#### Scenario: Still true after the delay
- **WHEN** a member marks a todo done and it is still done, and the owner's notification unread, 30 seconds later
- **THEN** the owner is sent one email

#### Scenario: Before the delay has passed
- **WHEN** the sender runs less than 30 seconds after the event
- **THEN** no email is sent for it

### Requirement: Stale emails are dropped
The system MUST NOT send a scheduled email if, when it becomes due, the event no longer holds, the addressee is no longer involved in the todo, or the notification has been read. A later event that does not undo or repeat the emailed one MUST NOT cancel the email.

#### Scenario: Done then undone
- **WHEN** a todo is marked done and reopened before the email is due
- **THEN** no "done" email is sent

#### Scenario: Flapping
- **WHEN** a todo is marked done, reopened and marked done again within the delay
- **THEN** at most one "done" email is sent, for the latest event

#### Scenario: Reopened then finished
- **WHEN** the owner reopens a todo and it is marked done again before the email is due
- **THEN** no "reopened" email is sent

#### Scenario: Access ended
- **WHEN** the addressee is removed, leaves, or the todo is deleted before an email about it is due
- **THEN** that email is not sent

#### Scenario: Already read
- **WHEN** the addressee reads the notification in the app before the email is due
- **THEN** no email is sent

#### Scenario: Unrelated later event
- **WHEN** Sam marks a todo done and, before the owner's email is due, Mia joins the todo and the owner is notified of that
- **THEN** the "Sam finished" email is still sent
