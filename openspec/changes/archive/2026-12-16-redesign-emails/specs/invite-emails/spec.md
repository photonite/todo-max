# Spec Delta

## MODIFIED Requirements

### Requirement: Invitation content
The email SHALL name the sender, show the title of the todo the person is invited to and contain the invitation URL, built from the app's configured public address. The subject MUST NOT contain the title. The email MUST NOT contain the todo's description, due date, subtasks, comments, attachments or activity. A long title SHALL be shortened.

#### Scenario: Delivered email
- **WHEN** an invitation email for a todo titled "book dentist" is delivered
- **THEN** its body shows the sender's name, "book dentist" and a working link to the invitation, and its subject does not contain "book dentist"

#### Scenario: Nothing beyond the title
- **WHEN** that todo has a description, a due date and subtasks
- **THEN** none of them appear in the email

#### Scenario: Opened by someone else
- **WHEN** a person who does not have the invited, verified address follows the link
- **THEN** the existing invite privacy rules apply and the page shows nothing about the todo

## ADDED Requirements

### Requirement: Introducing the app
An invitation to an address with no todo-max account SHALL explain in a few lines what todo-max is and how to join. An invitation to an existing user SHALL omit that introduction. Whether an address has an account MUST NOT be disclosed to the sender or to any other user.

#### Scenario: New person
- **WHEN** Alice invites an address that has never signed in
- **THEN** the email introduces todo-max and its main action reads "Join Alice"

#### Scenario: Existing user
- **WHEN** Alice invites Sam, who already uses todo-max
- **THEN** the email has no introduction and its main action reads "Accept"

#### Scenario: Sender learns nothing
- **WHEN** Alice invites one address with an account and one without
- **THEN** what Alice is shown, and what Alice can read from the backend directly, is the same for both

### Requirement: Invitation actions
The invitation SHALL offer a main action to accept and a secondary action to decline. Both SHALL open the invitation's page; neither MUST accept or decline anything by being opened.

#### Scenario: Decline
- **WHEN** Sam follows Decline and is signed in as the invited address
- **THEN** the invitation page opens asking them to confirm, and the invite is unchanged until they do

#### Scenario: A scanner follows the links
- **WHEN** a mail scanner requests both links
- **THEN** the invite is still pending

### Requirement: Invitations that assign
When the invitation was created by assigning a todo to the address, the email SHALL say that the sender has a job for the reader and show the assigned todo's title.

#### Scenario: Assigned before joining
- **WHEN** Lena assigns "book flights" to Nora's address, which creates an invite
- **THEN** Nora's email says Lena has a job for them and shows "book flights"
