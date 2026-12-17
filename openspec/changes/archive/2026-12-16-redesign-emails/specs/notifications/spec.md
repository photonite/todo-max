# Spec Delta

## MODIFIED Requirements

### Requirement: Delayed email
The system SHALL send a scheduled notification email to the addressee's verified address no sooner than 30 seconds after the event. The email names the actor, the event and the todo's title, links to that todo's screen, and SHALL show the todo's description, due date and subtasks as they are when it is sent, shortened where they are long. Comment text appears only in comment emails. Attachments MUST NOT appear.

#### Scenario: Still true after the delay
- **WHEN** a member marks a todo done and it is still done, and the owner's notification unread, 30 seconds later
- **THEN** the owner is sent one email, whose link opens that todo

#### Scenario: Before the delay has passed
- **WHEN** the sender runs less than 30 seconds after the event
- **THEN** no email is sent for it

#### Scenario: Assigned with details
- **WHEN** Mia is emailed that Alaa gave them "book flights", which has a description, a due date and two subtasks, one done
- **THEN** the email shows the description, the due date and both subtasks with their ticks

### Requirement: Comment emails
The system SHALL email a recipient about new comments once per unread comment notification: scheduled 30 seconds after the first comment it covers, stating who commented and how many comments there are when it is sent, and showing the text of up to the three latest of those comments that still exist, shortened where they are long. Further comments MUST NOT schedule another email until the recipient has read the notification.

#### Scenario: Burst
- **WHEN** Sam posts two comments twelve seconds apart and Alaa reads neither
- **THEN** Alaa is sent one email saying Sam left 2 comments on the todo, showing both, linking to the todo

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

#### Scenario: One of them deleted
- **WHEN** Sam posts two comments and deletes the first before the email is due
- **THEN** the email shows only the second

## ADDED Requirements

### Requirement: Email actions
Each notification email SHALL offer actions that open the app at the relevant todo with that step ready. Opening a link MUST NOT change anything: a change of status SHALL happen only after the person confirms in the app. An action MUST survive signing in first.

#### Scenario: Actions per email
- **WHEN** a notification email is delivered
- **THEN** its actions are: assigned "Take a look" and "Start it"; done "Take a look" and "Reopen"; subtask done "See what's left" on the parent; reopened "Open todo" and "Mark done"; comments "Reply"; invite declined "Invite someone else"

#### Scenario: Reopen from an email
- **WHEN** Alaa follows Reopen in the email saying Sam finished "book venue"
- **THEN** the todo opens asking whether to reopen it, and it stays done until Alaa confirms

#### Scenario: Reply
- **WHEN** Alaa follows Reply in a comment email
- **THEN** the todo opens with the comment box focused

#### Scenario: Signed out
- **WHEN** Mia follows Start it while signed out and then signs in
- **THEN** the todo opens asking whether to start it

#### Scenario: No longer applies
- **WHEN** Alaa follows Reopen and the todo has already been reopened
- **THEN** the todo opens without asking anything

#### Scenario: A scanner follows the links
- **WHEN** a mail scanner requests every link in a notification email
- **THEN** no todo, invite or assignment has changed
