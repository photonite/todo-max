# Spec Delta

## ADDED Requirements

### Requirement: Notifications open their todo
The system SHALL let a user open the todo a notification is about by selecting that notification in the list. A notification whose todo has been deleted MUST NOT be offered as a link.

#### Scenario: Todo still exists
- **WHEN** a user selects "Sam finished “book the flights”"
- **THEN** the notification list closes and that todo's screen opens

#### Scenario: Todo was deleted
- **WHEN** a user reads a notification about a deleted todo
- **THEN** it is shown as text and selecting it does nothing

#### Scenario: Access has ended
- **WHEN** a user selects a notification about a todo they can no longer read
- **THEN** they see the "not available" screen

## MODIFIED Requirements

### Requirement: Delayed email
The system SHALL send a scheduled notification email to the addressee's verified address no sooner than 30 seconds after the event. The email names the actor, the event and the todo's title, links to that todo's screen, and MUST NOT include the description.

#### Scenario: Still true after the delay
- **WHEN** a member marks a todo done and it is still done, and the owner's notification unread, 30 seconds later
- **THEN** the owner is sent one email, whose link opens that todo

#### Scenario: Before the delay has passed
- **WHEN** the sender runs less than 30 seconds after the event
- **THEN** no email is sent for it
