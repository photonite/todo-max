# todo-sharing Specification

## Purpose

Lets the owner of a todo share that single todo with any number of other signed-in people, and lets everyone involved follow and update it until it is finished.

## Requirements

### Requirement: Invite privacy
The system MUST NOT reveal anything about the todo behind an invite-mode URL until a user with the invited, verified email address is signed in.

#### Scenario: Signed-out visitor opens an invite
- **WHEN** a signed-out visitor opens an invite-mode URL
- **THEN** they see only that they have been invited and a prompt to continue with Google

#### Scenario: Wrong account
- **WHEN** a signed-in user whose verified email differs from the invited address opens the URL
- **THEN** they cannot accept, see the invited address masked (such as `s***@work.com`), and are offered a way to switch account

#### Scenario: Invited account
- **WHEN** a user with the invited, verified address opens the URL signed in
- **THEN** they see the title, the sender's name, the description and due date if set, and buttons to accept or reject

### Requirement: Reject a share
The system SHALL let a signed-in user who is eligible to accept a share reject it instead, after confirming. A user who rejected a share MUST NOT be able to accept it through the same URL. Rejecting does not change the todo's status.

#### Scenario: Reject an invite
- **WHEN** the invited user rejects the invite
- **THEN** they are told they rejected it, and the owner's list shows the invite as declined without a reload

#### Scenario: Reject a link
- **WHEN** a user rejects a link-mode share
- **THEN** it is declined for that user only, and another user can still accept it

#### Scenario: Not eligible
- **WHEN** the owner, the wrong account for an invite, or a signed-out visitor tries to reject
- **THEN** nothing changes

#### Scenario: Cancelled rejection
- **WHEN** a user chooses reject and then cancels the confirmation
- **THEN** the share is unchanged and can still be accepted

### Requirement: Invited address matching
The system SHALL compare an invited address with a user's verified address ignoring case. For `gmail.com` and `googlemail.com` addresses it SHALL also ignore dots before the `@` and treat the two domains as the same. Dots remain significant on every other domain.

#### Scenario: Gmail address with different dots
- **WHEN** `first.last@gmail.com` is invited and the signed-in user's verified address is `firstlast@gmail.com`
- **THEN** the user can see and accept the invite

#### Scenario: Googlemail alias
- **WHEN** `firstlast@googlemail.com` is invited and the signed-in user's verified address is `firstlast@gmail.com`
- **THEN** the user can see and accept the invite

#### Scenario: Dots on another domain
- **WHEN** `first.last@work.com` is invited and the signed-in user's verified address is `firstlast@work.com`
- **THEN** the user is treated as the wrong account

### Requirement: Conflicting description edits
The system MUST NOT silently overwrite a description change that the person saving has not seen.

#### Scenario: Stale save
- **WHEN** two people involved in a todo open the description for editing, one saves, and the other then saves
- **THEN** the second save is refused, and that person keeps their draft and is shown that the description changed

### Requirement: Live updates
The system SHALL show changes to a shared todo's status, description and members to everyone involved without a manual reload.

#### Scenario: Owner is watching
- **WHEN** the owner has their list open and a member marks the todo as done
- **THEN** the owner's list shows `done` within a few seconds

#### Scenario: Another member is watching
- **WHEN** Mia has her list open and Sam marks their shared todo as done
- **THEN** Mia's list shows `done` within a few seconds

#### Scenario: Removed while watching
- **WHEN** a member has their list open and the owner removes them
- **THEN** the todo leaves their list within a few seconds

#### Scenario: Removed while viewing the todo
- **WHEN** a member has the todo's screen open and the owner removes them or deletes the todo
- **THEN** within a few seconds the screen is replaced by the "not available" screen

### Requirement: Activity warning before sharing
When a todo has comments, or its activity contains earlier text from a description edit or a rename, the system SHALL tell the owner, before they invite anyone or create a link, that people who join will be able to see the comments and activity, including text that was since changed. No warning is shown for a todo with neither.

#### Scenario: Todo with history
- **WHEN** the owner opens sharing for a todo whose description or title has been changed
- **THEN** it warns that people who join will see the activity, including text that was changed or deleted

#### Scenario: Todo with comments
- **WHEN** the owner opens sharing for a todo that has a comment and has never been edited
- **THEN** it warns that people who join will see the earlier comments

#### Scenario: Todo without history
- **WHEN** the owner opens sharing for a todo with no comments, whose description and title have never been changed
- **THEN** no warning is shown

### Requirement: Invite people by email
The system SHALL let the owner invite any number of email addresses to a todo, at once or over time. Each invite has its own unguessable URL that only its address can accept. Only the owner can invite, except that the owner of any todo above a subtask can also invite to the subtask.

#### Scenario: Several addresses
- **WHEN** the owner invites `sam@example.com` and `mia@example.com` to the same todo
- **THEN** two pending invites exist, each with its own URL

#### Scenario: Inviting more people later
- **WHEN** the owner invites another address to a todo that already has members
- **THEN** the invite is created and existing members are unaffected

#### Scenario: Invalid address
- **WHEN** one of the entered addresses is not an email address
- **THEN** no invite is created for it and a validation message names it

#### Scenario: Already invited or joined
- **WHEN** the owner invites an address that already has a pending invite or belongs to a current member
- **THEN** no duplicate invite or member is created

#### Scenario: Withdraw a pending invite
- **WHEN** the owner removes an invite that has not been accepted
- **THEN** its URL stops working and nobody is notified

#### Scenario: Not the owner
- **WHEN** a member or any other user tries to invite someone to the todo
- **THEN** no invite is created

#### Scenario: Parent owner invites to a member's subtask
- **WHEN** Lena owns a todo, Sam added a subtask to it, and Lena invites an address to that subtask
- **THEN** the invite is created

### Requirement: Reusable invite link
The system SHALL let the owner turn on one invite link per todo that any number of people can join through until it is turned off. For a subtask, the owner of any todo above it can also create, replace and turn off the link. The link's URL is shown when it is created and is not retrievable later.

#### Scenario: Several people join
- **WHEN** two different users accept the same active link
- **THEN** both become members

#### Scenario: Turn the link off
- **WHEN** the owner turns the link off
- **THEN** its URL stops working, and people who already joined remain members

#### Scenario: Copy a new link
- **WHEN** the owner asks for a new link while one is active
- **THEN** a new URL is issued, the previous URL stops working, and current members are unaffected

#### Scenario: Not the owner
- **WHEN** a user who does not own the todo tries to create, replace or turn off its link
- **THEN** nothing changes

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

### Requirement: Join a shared todo
The system SHALL let an eligible signed-in user join a todo by accepting an invite or an active link, making them a member alongside any others.

#### Scenario: First member
- **WHEN** the first person joins an `open` todo
- **THEN** they become a member and the status becomes `accepted`

#### Scenario: Later member
- **WHEN** another person joins a todo that is `accepted`, `in_progress` or `done`
- **THEN** they become a member and the status is unchanged

#### Scenario: Two people join at once
- **WHEN** two eligible users accept the same link at the same time
- **THEN** both become members

#### Scenario: Already involved
- **WHEN** the owner or a current member accepts an invite or link for the todo
- **THEN** no membership is added and nobody is notified

#### Scenario: Invite already used
- **WHEN** anyone opens an invite URL that has already been accepted by its addressee, and is not that member or the owner
- **THEN** they are told it is no longer available and see nothing about the todo

### Requirement: Member permissions
A member SHALL be able to read the todo, change its status, and edit its title, description and due date. A member MUST NOT change its color, paper or owner, delete the todo, or add or remove other people. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Member edits the description
- **WHEN** a member saves a valid description
- **THEN** the owner and the other members see the new description

#### Scenario: Member changes a protected field
- **WHEN** a member sends a request to change the color or paper
- **THEN** the field is unchanged

#### Scenario: Member deletes
- **WHEN** a member sends a request to delete the todo
- **THEN** the todo still exists

#### Scenario: Member removes someone else
- **WHEN** a member sends a request to remove another member
- **THEN** that person is still a member

### Requirement: Group progress
A shared top-level todo SHALL have one status for everyone. Any member can move it from `accepted` to `in_progress`; the owner or any member can mark it `done`; the owner or any member can reopen it. A reopened todo that has members becomes `accepted`, except that undoing a completion restores the previous status as defined by the `todos` capability.

#### Scenario: A member starts work
- **WHEN** any member starts an `accepted` todo
- **THEN** its status becomes `in_progress` for everyone

#### Scenario: Anyone involved completes it
- **WHEN** the owner or any member marks an `accepted` or `in_progress` todo as done
- **THEN** its status becomes `done` for everyone

#### Scenario: Anyone involved reopens it
- **WHEN** the owner or any member reopens a `done` todo that has members
- **THEN** its status becomes `accepted`

#### Scenario: Owner cannot start
- **WHEN** an owner who is not assigned it requests `in_progress` on a shared todo
- **THEN** the status is unchanged

#### Scenario: Invalid transition
- **WHEN** anyone requests a status change not described above, such as `in_progress` on a todo with no direct members or board-derived access
- **THEN** the status is unchanged

#### Scenario: Undone completion
- **WHEN** the person who just marked an `in_progress` todo done undoes it in time
- **THEN** its status becomes `in_progress` for everyone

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

### Requirement: Leave a todo
The system SHALL let a member leave a todo after confirming, ending their own access. Leaving does not block them from joining again later.

#### Scenario: Leave
- **WHEN** a member leaves a todo
- **THEN** it disappears from their list and they can no longer read or change it

#### Scenario: Last member leaves
- **WHEN** the only member of an `accepted` or `in_progress` todo leaves
- **THEN** its status becomes `open`; a `done` todo stays `done`

#### Scenario: Join again
- **WHEN** a person who left accepts the todo's active link
- **THEN** they are a member again

#### Scenario: Owner
- **WHEN** the owner requests to leave their own todo
- **THEN** nothing changes

### Requirement: Member visibility
The owner and members of a todo SHALL see the names of everyone currently involved in it. A member MUST NOT see other members' email addresses, or the todo's pending or declined invites. The owner MAY see the name and photo of an invitee whose verified account is uniquely matched to that todo's invitation.

#### Scenario: Members see each other
- **WHEN** Sam and Mia are members of the same todo
- **THEN** each sees the other's name and the owner's name

#### Scenario: Pending invites are the owner's
- **WHEN** a member requests the todo's invites, through the UI or directly
- **THEN** no invited address is returned

#### Scenario: No longer connected
- **WHEN** two people stop sharing any todo
- **THEN** neither can read the other's profile, except for the inviting owner's uniquely matched invitee lookup

#### Scenario: Owner sees a uniquely verified invitee
- **WHEN** the owner requests the identity of an invitee and exactly one verified account matches the invited address
- **THEN** the owner can see that account's name and photo for that invitation

#### Scenario: Ambiguous or unverified invitee
- **WHEN** no verified account or more than one verified account matches an invited address
- **THEN** the invitee's profile is not returned

#### Scenario: Member requests invitee identities
- **WHEN** a member or outsider requests invitee identities directly
- **THEN** no pending or declined invitee identity is returned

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
- **THEN** neither Sam's name nor Sam's photo is returned, except through the inviting owner's uniquely matched invitee lookup

#### Scenario: Before joining
- **WHEN** someone views an invite link they have not accepted
- **THEN** no profile photos are shown

### Requirement: People on the note
The system SHALL show everyone on a todo as a stack of their photos on its note, each named on hover and focus. Everyone on a todo is its owner, its direct members, and the members of the shared boards it or a todo above it is on. Selecting a photo SHALL open the people details inline on the note, and the owner SHALL also have a share control next to the photos that opens them.

#### Scenario: Owner opens sharing
- **WHEN** the owner selects the share control or any photo
- **THEN** the note shows the members, the invites, the email invite form and the invite link controls inline

#### Scenario: Member opens the details
- **WHEN** a member selects a photo
- **THEN** the note lists the names of everyone on the todo and who owns it, with no invite or removal controls, and no share control is offered

#### Scenario: Closing
- **WHEN** the details are open and the user presses Escape outside a text field
- **THEN** the details close and the note stays open

#### Scenario: A person on it through a board
- **WHEN** Ana is on a todo only because she is a member of the shared board it is on
- **THEN** her photo is among the people on the note, and the owner has no remove control for her

#### Scenario: Both direct and on the board
- **WHEN** Mia is a direct member of a todo and also a member of the shared board it is on
- **THEN** she is shown once, as a direct member, and keeps being shown if she leaves the board

#### Scenario: Moved off the shared board
- **WHEN** a todo is removed from a shared board, or moved to a board that is not shared
- **THEN** the people on it are its owner and direct members again, as before it was on that board

#### Scenario: On two shared boards
- **WHEN** a todo is on two shared boards
- **THEN** the members of both are among its people, each shown once

#### Scenario: A subtask
- **WHEN** a subtask's parent is on a shared board
- **THEN** that board's members are among the subtask's people

#### Scenario: Personal boards add no one
- **WHEN** a todo is on a person's personal board
- **THEN** that board adds no one to its people

### Requirement: Progress on a subtask
A subtask SHALL be `open`, `in_progress` or `done`, and anyone on it can move it between them. It MUST NOT become `accepted`, whoever joins or leaves.

#### Scenario: Starting a subtask
- **WHEN** anyone on an `open` subtask starts it
- **THEN** its status becomes `in_progress`

#### Scenario: Reopening a subtask
- **WHEN** anyone on a `done` subtask reopens it
- **THEN** its status becomes `open`

#### Scenario: Someone joins
- **WHEN** a person accepts an invite to an `open` subtask
- **THEN** its status stays `open`

### Requirement: An assigned owner can start
The owner of a shared top-level todo SHALL be able to start it while they are one of its assignees.

#### Scenario: Owner assigned
- **WHEN** an owner who has assigned their shared `accepted` todo to themselves starts it
- **THEN** its status becomes `in_progress`

### Requirement: Start a board-shared open todo
A board member SHALL be able to start an `open` todo with no direct members directly as `in_progress` without creating direct membership.

#### Scenario: Board member starts an open todo
- **WHEN** a board member starts an `open` todo on the board that has no direct members
- **THEN** its status becomes `in_progress` without adding a direct todo member

### Requirement: Board-derived todo access
A current member of a shared board SHALL have the same card actions as a direct todo member for cards on that board, as defined by `Member permissions` and `Group progress`, and SHALL be shown among the people on those cards. Board-derived access SHALL NOT create or change direct todo membership, or make board members recipients of per-todo notifications. Joining or leaving a board SHALL NOT change a todo's status, activity or direct members.

#### Scenario: Board member acts on a card
- **WHEN** a board member changes a card's status or editable content through the board
- **THEN** the action is allowed under the same rules as for a direct todo member

#### Scenario: Board member is not a todo collaborator
- **WHEN** a todo owner or direct member views the people on a todo that is on a shared board
- **THEN** the board's members are listed with the owner and direct members, and none of them has become a direct todo member

#### Scenario: Board membership changes
- **WHEN** a person joins or leaves a board that contains a todo
- **THEN** the todo's status, activity and direct todo memberships remain unchanged

#### Scenario: Board member is not a notification recipient
- **WHEN** a per-todo notification is sent for a card on a shared board
- **THEN** a person receives it only if they independently qualify as a notification recipient, not solely because they belong to the board

#### Scenario: Board access is revoked
- **WHEN** a person's board membership ends and they have no ownership or direct todo-sharing access to a card on that board
- **THEN** board-derived access to the card ends and they are no longer shown among its people

#### Scenario: Other access remains
- **WHEN** a person's board membership ends but they own the card or remain a direct todo member
- **THEN** their independent access remains and they stay among its people

### Requirement: People through a board are named and kept current
Everyone shown among the people on a todo SHALL be named, with their photo, to everyone who can see that todo, including a direct member who is not on the todo's board, without giving that person any sight of the board. A change to who is on a todo through a board SHALL reach everyone who can see the todo, whether or not they are on the board, without notifying them.

#### Scenario: Named outside the board
- **WHEN** a direct member who is not on a shared board opens a todo that is on it
- **THEN** the board's members are shown by name and photo, and the board itself is not visible to that person

#### Scenario: Unrelated people
- **WHEN** someone is on neither the todo nor its board
- **THEN** they cannot read the board members' names or photos

#### Scenario: A change reaches everyone on the todo
- **WHEN** a member joins or leaves the board, or the todo is added to or taken off it
- **THEN** the people shown on that todo, including direct members outside the board and people reaching it through another board, see the updated list without reloading, and none of them is sent a notification
