# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: History warning before sharing`
- TO: `### Requirement: Activity warning before sharing`

## ADDED Requirements

### Requirement: People on the note
The system SHALL show everyone on a todo as a stack of their photos on its note, each named on hover and focus. Selecting a photo SHALL open the people details inline on the note, and the owner SHALL also have a share control next to the photos that opens them.

#### Scenario: Owner opens sharing
- **WHEN** the owner selects the share control or any photo
- **THEN** the note shows the members, the invites, the email invite form and the invite link controls inline

#### Scenario: Member opens the details
- **WHEN** a member selects a photo
- **THEN** the note lists the names of everyone on the todo and who owns it, with no invite or removal controls, and no share control is offered

#### Scenario: Closing
- **WHEN** the details are open and the user presses Escape outside a text field
- **THEN** the details close and the note stays open

## MODIFIED Requirements

### Requirement: Activity warning before sharing
When a todo's activity contains earlier text, from a description edit or a rename, the system SHALL tell the owner, before they invite anyone or create a link, that people who join will be able to see the activity including text that was since changed or deleted. No warning is shown for a todo without such entries.

#### Scenario: Todo with history
- **WHEN** the owner opens sharing for a todo whose description or title has been changed
- **THEN** it warns that people who join will see the activity, including text that was changed or deleted

#### Scenario: Todo without history
- **WHEN** the owner opens sharing for a todo whose description and title have never been changed
- **THEN** no warning is shown

### Requirement: Invite link preview
The system SHALL show anyone opening an active link the todo's title and the owner's name, and SHALL also show the description and due date once they are signed in. It MUST NOT reveal the description or due date to a signed-out visitor, or the activity, other members or the owner's email address to anyone before they join.

#### Scenario: Signed-out visitor
- **WHEN** a signed-out visitor opens an active link
- **THEN** they see the title, the owner's name and a prompt to continue with Google

#### Scenario: Signed-in user
- **WHEN** a signed-in user who is not involved in the todo opens an active link
- **THEN** they see the title, the owner's name, the description and due date if set, and buttons to accept or reject

#### Scenario: Link others have used
- **WHEN** a signed-in user who is not involved opens a link that other people have already joined through
- **THEN** they can still accept, and are not shown who the members are

#### Scenario: Dead link
- **WHEN** anyone opens a URL that does not exist, was turned off or was replaced
- **THEN** they see the same "no longer available" response

### Requirement: Remove a person
The system SHALL let the owner remove any member at any time, ending that person's access and no one else's. A removed person MUST NOT be able to rejoin through the invite link, and SHALL be able to rejoin through a new email invite from the owner.

#### Scenario: Remove one of several
- **WHEN** the owner removes Sam from a todo that Sam and Mia are members of
- **THEN** Sam can no longer read or change it, and Mia's access and the status are unchanged

#### Scenario: Removed person opens the link
- **WHEN** a removed person accepts the todo's active link, or a new one
- **THEN** they do not become a member and are told it is no longer available

#### Scenario: Invited back
- **WHEN** the owner sends a removed person a new invite by email and they accept it
- **THEN** they are a member again

#### Scenario: Removing the last member
- **WHEN** the owner removes the only member of an `accepted` or `in_progress` todo
- **THEN** its status becomes `open`; a `done` todo stays `done`

#### Scenario: Description after removal
- **WHEN** a member who edited the description is removed
- **THEN** the description and the activity, including their name, remain visible to those still involved

### Requirement: Profile photos
The system SHALL show the people on a todo with their Google profile photo, and with colored initials when they have none or it cannot be loaded. A photo SHALL be visible only to people who can already see that person's name, and MUST only be loaded from Google's profile image host.

#### Scenario: Member with a photo
- **WHEN** Alice opens a todo that Sam is a member of and Sam has a Google photo
- **THEN** she sees Sam's photo among the people on the todo, named Sam

#### Scenario: No photo
- **WHEN** a person has no photo, or their photo fails to load
- **THEN** their initials are shown in its place

#### Scenario: Photo address on another host
- **WHEN** a user sets their account's photo address to a server that is not Google's profile image host
- **THEN** it is not stored as their photo and nobody's browser requests it

#### Scenario: Not connected
- **WHEN** a user who shares no todo with Sam requests Sam's profile
- **THEN** neither Sam's name nor Sam's photo is returned

#### Scenario: Before joining
- **WHEN** someone views an invite link they have not accepted
- **THEN** no profile photos are shown

## REMOVED Requirements

### Requirement: Description history
**Reason**: Description edits become one kind of entry in the todo's activity, and are specified by the `activity` capability.
**Migration**: Existing history entries are carried over as description edits, with their author, time and texts.
