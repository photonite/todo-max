# Spec Delta

## ADDED Requirements

### Requirement: Comment notifications
When someone comments on a todo, the system SHALL notify the owner and every current member except the author in the app. A recipient SHALL have at most one unread comment notification per todo, which states how many comments it covers and who wrote them.

#### Scenario: First comment
- **WHEN** Sam comments on a todo shared by Alaa with Sam and Mia
- **THEN** Alaa and Mia are each notified that Sam commented, and Sam is not notified

#### Scenario: More comments before reading
- **WHEN** Sam and then Mia comment again before Alaa has read the notification
- **THEN** Alaa still has one notification for that todo, reading that Sam and Mia left 3 comments, and it moves to the top of the list

#### Scenario: After reading
- **WHEN** Alaa has read the notification and Sam comments again
- **THEN** Alaa gets a new notification that counts only the new comment

#### Scenario: Comment deleted
- **WHEN** the only comment an unread notification covers is deleted
- **THEN** the notification is removed

#### Scenario: Edits are silent
- **WHEN** an author edits a comment
- **THEN** no notification is created or changed

#### Scenario: App is open
- **WHEN** a comment is added to a notification the recipient already has unread, while they have the app open
- **THEN** a toast appears with the updated text, without a reload

### Requirement: Opening a todo reads its comment notification
The system SHALL mark a user's comment notification for a todo as read when the user has that todo's screen open and visible, including for comments that arrive while it is open.

#### Scenario: Opened from the board
- **WHEN** Alaa has an unread comment notification for a todo and opens that todo from the board
- **THEN** the notification becomes read, without Alaa opening the notification list

#### Scenario: Arrives while looking
- **WHEN** Alaa has the todo open in a visible tab and Sam comments
- **THEN** Alaa's notification for it becomes read

#### Scenario: Tab in the background
- **WHEN** Alaa has the todo open in a hidden tab and Sam comments
- **THEN** the notification stays unread until Alaa returns to the tab

### Requirement: Comment emails
The system SHALL email a recipient about new comments once per unread comment notification: scheduled 30 seconds after the first comment it covers, stating who commented and how many comments there are when it is sent. Further comments MUST NOT schedule another email until the recipient has read the notification.

#### Scenario: Burst
- **WHEN** Sam posts two comments twelve seconds apart and Alaa reads neither
- **THEN** Alaa is sent one email saying Sam left 2 comments on the todo, without their text, linking to the todo

#### Scenario: Already emailed
- **WHEN** Alaa has been emailed about comments on a todo, has not read them, and Mia comments
- **THEN** no further email is sent to Alaa

#### Scenario: Re-armed
- **WHEN** Alaa opens the todo and Sam comments again an hour later
- **THEN** Alaa is sent a new email

#### Scenario: Read in time
- **WHEN** Alaa opens the todo within 30 seconds of Sam's comment
- **THEN** no email is sent

#### Scenario: Deleted in time
- **WHEN** Sam deletes their only comment before the email is due
- **THEN** no email is sent

#### Scenario: Access ended
- **WHEN** Alaa leaves the todo before the email is due
- **THEN** no email is sent

## MODIFIED Requirements

### Requirement: Delayed email
The system SHALL send a scheduled notification email to the addressee's verified address no sooner than 30 seconds after the event. The email names the actor, the event and the todo's title, links to that todo's screen, and MUST NOT include the description or the text of any comment.

#### Scenario: Still true after the delay
- **WHEN** a member marks a todo done and it is still done, and the owner's notification unread, 30 seconds later
- **THEN** the owner is sent one email, whose link opens that todo

#### Scenario: Before the delay has passed
- **WHEN** the sender runs less than 30 seconds after the event
- **THEN** no email is sent for it
