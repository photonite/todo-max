# todo-sharing Specification

## Purpose

Lets the owner of a todo hand that single todo to one other signed-in person, and lets both of them follow and update it until it is finished.

## Requirements

### Requirement: Create a share
The system SHALL let the owner create a share for a todo in either link mode or invite mode, and SHALL give the owner a URL to copy. A todo has at most one active share. Only the owner can create a share.

#### Scenario: Link share
- **WHEN** the owner shares an unshared todo in link mode
- **THEN** the owner receives a URL that is not guessable

#### Scenario: Invite share
- **WHEN** the owner shares an unshared todo in invite mode with a valid email address
- **THEN** the owner receives a URL that only that address can accept

#### Scenario: Invalid invite address
- **WHEN** the owner enters something that is not an email address
- **THEN** no share is created and a validation message is shown

#### Scenario: Already shared
- **WHEN** someone tries to create a share for a todo that has an active share
- **THEN** no second share is created

#### Scenario: Not the owner
- **WHEN** a user who does not own the todo tries to share it
- **THEN** no share is created

### Requirement: Link preview
The system SHALL show anyone opening an unaccepted link-mode URL the todo's title and the sender's name, and SHALL also show the description and due date once they are signed in. It MUST NOT reveal the description or due date to a signed-out visitor, or the history or the sender's email address to anyone before acceptance.

#### Scenario: Signed-out visitor opens a link
- **WHEN** a signed-out visitor opens an unaccepted link-mode URL
- **THEN** they see the title, the sender's name and a prompt to continue with Google

#### Scenario: Signed-in user opens a link
- **WHEN** a signed-in user who is not the owner opens an unaccepted link-mode URL
- **THEN** they see the title, the sender's name, the description and due date if set, and buttons to accept or reject

#### Scenario: Link already accepted by someone else
- **WHEN** anyone other than the owner or the recipient opens a URL that has been accepted
- **THEN** they are told it is no longer available and see nothing about the todo

#### Scenario: Unknown or revoked link
- **WHEN** anyone opens a URL that does not exist or was revoked
- **THEN** they see the same "no longer available" response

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

### Requirement: Accept a share
The system SHALL let an eligible signed-in user accept an active share. Acceptance makes them the todo's only recipient, and only the first acceptance succeeds.

#### Scenario: Accept
- **WHEN** an eligible user accepts a share of an `open` todo
- **THEN** they become the recipient and the status becomes `accepted`

#### Scenario: Accepting a done todo
- **WHEN** an eligible user accepts a share of a todo that is already `done`
- **THEN** they become the recipient and the status stays `done`

#### Scenario: Two people accept at once
- **WHEN** two eligible users accept the same link at the same time
- **THEN** exactly one becomes the recipient and the other is told it is no longer available

#### Scenario: Owner opens their own link
- **WHEN** the owner tries to accept their own share
- **THEN** the share is not accepted and remains available

### Requirement: Recipient permissions
The recipient SHALL be able to read the todo, change its status and edit its description. The recipient MUST NOT change the title, due date or owner, delete the todo, or manage its share. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Recipient edits the description
- **WHEN** the recipient saves a valid description
- **THEN** the owner sees the new description

#### Scenario: Recipient changes a protected field
- **WHEN** the recipient sends a request to change the title or due date
- **THEN** the field is unchanged

#### Scenario: Recipient deletes
- **WHEN** the recipient sends a request to delete the todo
- **THEN** the todo still exists

### Requirement: Shared progress
The system SHALL let the recipient move a shared todo from `accepted` to `in_progress`, let either person mark it `done`, and let either person reopen it. A reopened todo that has a recipient becomes `accepted`, and only the recipient can move it to `in_progress` again.

#### Scenario: Recipient starts work
- **WHEN** the recipient starts an `accepted` todo
- **THEN** its status becomes `in_progress`

#### Scenario: Either person completes it
- **WHEN** the owner or the recipient marks an `accepted` or `in_progress` todo as done
- **THEN** its status becomes `done`

#### Scenario: Owner reopens
- **WHEN** the owner reopens a `done` todo that has a recipient
- **THEN** its status becomes `accepted`

#### Scenario: Recipient reopens
- **WHEN** the recipient reopens a `done` todo
- **THEN** its status becomes `accepted`

#### Scenario: Invalid transition
- **WHEN** either person requests a status change not described above, such as `in_progress` on a todo with no recipient
- **THEN** the status is unchanged

### Requirement: Description history
The system SHALL record every change to a todo's description with the previous text, the new text, who made it and when. History is visible to the owner and the current recipient, newest first, and MUST NOT be editable by either.

#### Scenario: Recipient edit is recorded
- **WHEN** the recipient changes the description
- **THEN** the history shows the old and new text, the recipient's name and the time

#### Scenario: Owner edit is recorded
- **WHEN** the owner changes or clears the description
- **THEN** the history shows that change attributed to the owner

#### Scenario: Unrelated edit
- **WHEN** someone changes the status or saves without altering the description
- **THEN** no history entry is added

#### Scenario: Outsider
- **WHEN** a user who is neither the owner nor the current recipient requests the history
- **THEN** no history is returned

### Requirement: Conflicting description edits
The system MUST NOT silently overwrite a description change that the person saving has not seen.

#### Scenario: Stale save
- **WHEN** both people open the description for editing, one saves, and the other then saves
- **THEN** the second save is refused, and that person keeps their draft and is shown that the description changed

### Requirement: Live updates
The system SHALL show changes to a shared todo's status and description to the owner and the recipient without a manual reload.

#### Scenario: Owner is watching
- **WHEN** the owner has their list open and the recipient marks the todo as done
- **THEN** the owner's list shows `done` within a few seconds

### Requirement: Revoke a share
The system SHALL let the owner revoke a share at any time. Revoking invalidates the URL and ends the recipient's access. An `accepted` or `in_progress` todo returns to `open`; a `done` todo stays `done`.

#### Scenario: Revoke after acceptance
- **WHEN** the owner revokes the share of an `in_progress` todo
- **THEN** the former recipient can no longer read or change it, and its status is `open`

#### Scenario: Description after revoke
- **WHEN** a share is revoked after the recipient edited the description
- **THEN** the description and its history remain visible to the owner

#### Scenario: Share again
- **WHEN** the owner creates a new share after revoking
- **THEN** a new URL is issued and the old one stays invalid

### Requirement: History warning before sharing
When a todo has description history, the system SHALL tell the owner, before they create a share of either mode, that the recipient will be able to see that history including text that was since deleted. No warning is shown for a todo without history.

#### Scenario: Todo with history
- **WHEN** the owner opens the share form for a todo whose description has been changed
- **THEN** the form warns that the recipient will see the description history, including deleted text

#### Scenario: Todo without history
- **WHEN** the owner opens the share form for a todo whose description has never been changed
- **THEN** no warning is shown
