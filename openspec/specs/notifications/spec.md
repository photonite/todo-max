# notifications Specification

## Purpose

Tells each person on a shared todo about the things the other person did that matter to them, in the app and, for the events worth interrupting for, by email.

## Requirements

### Requirement: Never notify the actor
The system MUST NOT create a notification for the user whose action caused the event.

#### Scenario: Own action
- **WHEN** a user marks a shared todo as done
- **THEN** that user receives no notification about it

#### Scenario: Unshared todo
- **WHEN** a user completes, reopens or deletes a todo that has no recipient
- **THEN** no notification is created

### Requirement: Owner notifications
The system SHALL notify the owner of a todo when its recipient accepts it, starts it, marks it done or reopens it, and when an invited person rejects the invite.

#### Scenario: Accepted
- **WHEN** a user accepts a share
- **THEN** the owner receives an in-app notification naming that user and the todo, and no email

#### Scenario: Started
- **WHEN** the recipient moves the todo to `in_progress`
- **THEN** the owner receives an in-app notification and no email

#### Scenario: Done
- **WHEN** the recipient marks the todo as done
- **THEN** the owner receives an in-app notification and an email is scheduled

#### Scenario: Reopened by the recipient
- **WHEN** the recipient reopens the todo
- **THEN** the owner receives an in-app notification and no email

#### Scenario: Invite rejected
- **WHEN** the invited person rejects an invite for the first time
- **THEN** the owner receives an in-app notification and an email is scheduled

#### Scenario: Link rejected
- **WHEN** a user rejects a link-mode share
- **THEN** no notification is created

### Requirement: Recipient notifications
The system SHALL notify the recipient of a todo when its owner marks it done, reopens it, revokes their access or deletes it.

#### Scenario: Done by the owner
- **WHEN** the owner marks the shared todo as done
- **THEN** the recipient receives an in-app notification and no email

#### Scenario: Reopened by the owner
- **WHEN** the owner reopens the shared todo
- **THEN** the recipient receives an in-app notification and an email is scheduled

#### Scenario: Revoked
- **WHEN** the owner revokes an accepted share
- **THEN** the former recipient receives one in-app notification saying they no longer have access, and no email

#### Scenario: Deleted
- **WHEN** the owner deletes a todo that has a recipient
- **THEN** the recipient receives one in-app notification saying it was deleted, and no email

#### Scenario: Revoking a share nobody accepted
- **WHEN** the owner revokes a share that has no recipient
- **THEN** no notification is created

### Requirement: Description edits are silent
The system MUST NOT create a notification when either person edits a todo's description, title or due date.

#### Scenario: Description edited
- **WHEN** the recipient changes the description of a shared todo
- **THEN** no notification is created for either person

### Requirement: Notifications outlive the todo
A notification SHALL keep the todo's title and the actor's name as they were when the event happened, and SHALL remain readable after the todo is deleted or the reader loses access to it.

#### Scenario: After deletion
- **WHEN** a user reads a notification about a todo that has since been deleted
- **THEN** it still shows the title and who acted

#### Scenario: Renamed later
- **WHEN** the owner renames a todo after a notification was created
- **THEN** the existing notification shows the earlier title

### Requirement: Notifications are private
A notification MUST be readable only by the user it is addressed to. That user SHALL be able to mark it read and MUST NOT be able to create notifications or change their content. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Another user's notification
- **WHEN** user B requests or tries to mark read a notification addressed to user A
- **THEN** nothing is returned or changed

#### Scenario: Forged notification
- **WHEN** a user sends a direct request to create a notification
- **THEN** it is refused

### Requirement: In-app notifications
The system SHALL show a signed-in user their unread count and a list of their notifications, newest first, and SHALL mark their notifications as read when they open the list. Notifications that were unread when the list was opened stay highlighted until it is closed.

#### Scenario: Arrives while the app is open
- **WHEN** a notification is created for a user who has the app open
- **THEN** a toast appears and the unread count increases within a few seconds, without a reload

#### Scenario: Arrives while the app is closed
- **WHEN** a user opens the app after notifications were created for them
- **THEN** the unread count includes them and they appear in the list

#### Scenario: Opening the list
- **WHEN** the user opens the notification list while they have unread notifications
- **THEN** the unread count becomes zero and stays zero after a reload, and those notifications are highlighted until the list is closed

### Requirement: Delayed email
The system SHALL send a scheduled notification email to the addressee's verified address no sooner than 30 seconds after the event. The email names the actor, the event and the todo's title, links to the app, and MUST NOT include the description.

#### Scenario: Still true after the delay
- **WHEN** the recipient marks a todo done and it is still done and unread 30 seconds later
- **THEN** the owner is sent one email

#### Scenario: Before the delay has passed
- **WHEN** the sender runs less than 30 seconds after the event
- **THEN** no email is sent for it

### Requirement: Stale emails are dropped
The system MUST NOT send a scheduled email if, when it becomes due, the event no longer holds or the notification has been read.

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
- **WHEN** the share is revoked or the todo is deleted before an email about it is due
- **THEN** that email is not sent

#### Scenario: Already read
- **WHEN** the addressee reads the notification in the app before the email is due
- **THEN** no email is sent

### Requirement: Email failures are isolated
A failure to send an email MUST NOT affect the action that caused it or the in-app notification. The system SHALL retry a failed email a bounded number of times and MUST NOT send the same email twice because the sender ran concurrently.

#### Scenario: Mail server unavailable
- **WHEN** the mail server cannot be reached
- **THEN** the todo change and in-app notification stand, and the email is retried on a later run

#### Scenario: Repeated failure
- **WHEN** an email has failed five times
- **THEN** it is no longer retried

#### Scenario: Overlapping runs
- **WHEN** two sender runs start at the same time
- **THEN** each due email is sent once
