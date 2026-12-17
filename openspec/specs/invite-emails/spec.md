# invite-emails Specification

## Purpose

Delivers a share invitation to the invited person by email, so the owner does not have to copy and send the link themselves.

## Requirements

### Requirement: Send an invitation email
When the owner invites one or more email addresses, the system SHALL offer to email the invitations, selected by default, and if selected SHALL send each address its own invitation immediately. It MUST NOT send an email for the reusable invite link or when the owner deselects the option.

#### Scenario: Invite with email
- **WHEN** the owner creates an invite for `sam@example.com` with the option selected
- **THEN** one email is sent to that address and the owner is told it was sent

#### Scenario: Invite without email
- **WHEN** the owner deselects the option and creates the invite
- **THEN** no email is sent and the owner receives the link to copy

#### Scenario: Link share
- **WHEN** the owner turns on or replaces the invite link
- **THEN** no email is sent

#### Scenario: Several addresses
- **WHEN** the owner invites `sam@example.com` and `mia@example.com` together with the option selected
- **THEN** each address receives one email containing only its own invitation link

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

### Requirement: The link survives an email failure
The system SHALL show the owner each new invitation's link whether or not its email was sent. A failure to send MUST NOT undo the invite or affect other invitations made with it, and the owner MUST be told which emails did not go out.

#### Scenario: Mail server unavailable
- **WHEN** the owner creates an invite and the mail server cannot be reached
- **THEN** the invite exists, and the owner sees that the email could not be sent together with the link to copy

#### Scenario: Email not configured
- **WHEN** the owner creates an invite on an installation with no mail server configured
- **THEN** the invite exists, no success message about email is shown, and the owner gets the link to copy

#### Scenario: One of several fails
- **WHEN** the owner invites two addresses and only one email can be sent
- **THEN** both invites exist, and the owner sees which address was emailed and which was not, each with its link

### Requirement: Sending limit
The system MUST NOT attempt more than 20 invitation emails for one user in any 24 hours. Each address counts as one. The limit MUST hold under concurrent and direct requests, and MUST NOT be reset by withdrawing invites, removing people or deleting todos.

#### Scenario: Over the limit
- **WHEN** a user who has sent 20 invitation emails in the last 24 hours creates another invite with the option selected
- **THEN** the invite is created, no email is sent, and they are told they reached the daily limit and given the link

#### Scenario: Deleting does not reset it
- **WHEN** a user at the limit deletes the todos they invited people to
- **THEN** they are still at the limit

#### Scenario: Window passes
- **WHEN** the oldest counted email becomes more than 24 hours old
- **THEN** the user can send another

#### Scenario: Limit reached partway
- **WHEN** a user with one email left in the window invites three addresses
- **THEN** all three invites are created, one is emailed, and the other two are reported as over the limit

### Requirement: Only the owner's own invitation
An invitation email MUST be sent only for a pending email invite to a todo the requesting user owns, only to the address stored on that invite, and at most once per invite.

#### Scenario: Someone else's share
- **WHEN** a user requests an invitation email for an invite to a todo they do not own
- **THEN** no email is sent

#### Scenario: Repeated request
- **WHEN** an invitation email is requested a second time for the same invite
- **THEN** no second email is sent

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
