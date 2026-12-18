# activity Specification

## Purpose
Keeps a record of what happened on a todo and who did it, so that everyone taking part can follow its progress and see how it got to where it is.

## Requirements

### Requirement: Changes to a todo are recorded
The system SHALL record an activity entry, with the person responsible and the time, when a todo is created or renamed, when its due date is set, changed or cleared, and when its description changes. Renames, due date changes and description edits SHALL keep both the previous and the new value.

#### Scenario: Created
- **WHEN** Lena creates a todo
- **THEN** its activity shows that Lena created it

#### Scenario: Renamed
- **WHEN** the owner renames a todo from "Trip" to "Plan the trip"
- **THEN** its activity shows that the owner renamed it, with both titles

#### Scenario: Due date
- **WHEN** the owner sets, changes or clears the due date
- **THEN** its activity shows which of the three happened, with the dates involved

#### Scenario: Description edited
- **WHEN** a member changes the description
- **THEN** its activity shows that member's name, and the old and new text can be viewed

#### Scenario: Several fields in one save
- **WHEN** the owner changes the title and the due date in one save
- **THEN** a rename entry and a due date entry are both recorded

#### Scenario: Nothing recorded
- **WHEN** someone saves without changing anything, changes only the color or paper, or pins or unpins the todo
- **THEN** no activity entry is added

### Requirement: Progress is recorded
The system SHALL record an activity entry when someone starts a todo, marks it done, reopens it or undoes their completion. A status change that only follows from someone joining, leaving or being removed MUST NOT add an entry of its own.

#### Scenario: Started
- **WHEN** Sam moves a shared todo to `in_progress`
- **THEN** its activity shows that Sam started it

#### Scenario: Done and reopened
- **WHEN** Mia marks the todo done and Sam later reopens it
- **THEN** its activity shows both entries, each with the right name

#### Scenario: Completion undone
- **WHEN** Mia marks the todo done and then undoes it
- **THEN** its activity shows that Mia marked it done and then that Mia undid it, and no reopen entry

#### Scenario: Status follows membership
- **WHEN** the first person joins an `open` todo, or the last member leaves an `accepted` one
- **THEN** only the join or leave entry is recorded

### Requirement: Membership is recorded
The system SHALL record an activity entry when a person accepts an invite, joins through the invite link, leaves, or is removed by the owner.

#### Scenario: Invite accepted
- **WHEN** Sam accepts an emailed invite
- **THEN** the activity shows that Sam accepted the invite

#### Scenario: Joined with the link
- **WHEN** Mia joins through the invite link
- **THEN** the activity shows that Mia joined with the link

#### Scenario: Left
- **WHEN** Sam leaves the todo
- **THEN** the activity shows that Sam left

#### Scenario: Removed
- **WHEN** the owner removes Sam
- **THEN** the activity shows that the owner removed Sam

### Requirement: Invites and the invite link are recorded
The system SHALL record an activity entry when the owner invites an address, withdraws a pending invite, or turns the invite link on, replaces it or turns it off, and when an invited person declines. Declining the invite link MUST NOT be recorded.

#### Scenario: Invited and withdrawn
- **WHEN** the owner invites an address and later withdraws the invite
- **THEN** the activity shows both

#### Scenario: Invite declined
- **WHEN** an invited person declines
- **THEN** the activity shows that an invite was declined

#### Scenario: Link lifecycle
- **WHEN** the owner turns the link on, later replaces it, and finally turns it off
- **THEN** the activity shows exactly three entries: turned on, replaced, turned off

#### Scenario: Link declined
- **WHEN** someone opens the invite link and declines it
- **THEN** no activity entry is added

### Requirement: Activity is shared by all participants
The system SHALL show a todo's activity to its owner and all of its current members, including entries from before a member joined. It MUST NOT return any of it to anyone else, and no participant can add, change or delete entries directly.

#### Scenario: Later joiner
- **WHEN** Mia joins a todo that Sam accepted and started last week
- **THEN** she sees the entries for Sam accepting and starting it

#### Scenario: Outsider
- **WHEN** a user who is neither the owner nor a current member requests a todo's activity
- **THEN** no entries are returned

#### Scenario: Removed member
- **WHEN** a member has been removed or has left
- **THEN** they can no longer read the todo's activity

#### Scenario: Forging or erasing
- **WHEN** the owner or a member sends a direct request to insert, change or delete an activity entry
- **THEN** the activity is unchanged

#### Scenario: Former participants
- **WHEN** someone who acted on the todo has since left or been removed
- **THEN** their entries remain, with their name as it was at the time

#### Scenario: Todo deleted
- **WHEN** the owner deletes the todo
- **THEN** its activity is deleted with it

### Requirement: Invited addresses stay private
The system SHALL show an invitee's name and photo in invite-related activity to the owner when a verified account can be identified, without displaying the email address. A member MUST NOT be able to obtain an invited address, or the identity of a person who declined an invite, from the activity, whether through the UI or by querying the backend directly.

#### Scenario: Owner reads an invite entry
- **WHEN** the owner views the activity of a todo they invited `mia@example.com` to
- **THEN** the entry names Mia and shows her photo if her verified account is available, or says someone otherwise

#### Scenario: Member reads an invite entry
- **WHEN** a member views the same entry
- **THEN** it reads that the owner invited someone, and the address appears nowhere in the data sent to them

#### Scenario: Member reads a decline
- **WHEN** an invited person declines and a member views the activity
- **THEN** the entry says an invite was declined, without the address or the name of the person who declined

### Requirement: Activity on the todo screen
The system SHALL show the activity on the todo's screen as one small line per entry, naming the viewer as "You", in a single timeline with the todo's comments, ordered oldest first. It SHALL show the five most recent entries at first, reveal older ones ten at a time above them, and SHALL add new entries without a reload. Joining, starting and finishing are conveyed by their entries, without a separate status line.

#### Scenario: Own actions
- **WHEN** Sam views an entry for something Sam did
- **THEN** it begins with "You"

#### Scenario: Events and comments together
- **WHEN** Sam comments "found a flight" and then marks the todo done
- **THEN** the timeline shows Sam's comment and, below it, a smaller line saying Sam marked this done

#### Scenario: Long activity
- **WHEN** a todo has more entries than are shown at first
- **THEN** the newest five are shown, with a control above them that says how many older entries it will reveal

#### Scenario: Revealing a page
- **WHEN** a todo has 30 entries and a participant selects "Show 10 older"
- **THEN** the newest fifteen are shown, with controls to show 10 more or to show less

#### Scenario: Last page
- **WHEN** two older entries remain hidden
- **THEN** the control reads "Show 2 older", and it is gone once they are shown

#### Scenario: Collapsing
- **WHEN** a participant has revealed older entries and selects "Show less"
- **THEN** only the newest five are shown again

#### Scenario: Live
- **WHEN** Lena has a todo's screen open and Sam starts it
- **THEN** "Sam started this" appears within a few seconds

#### Scenario: Older todo
- **WHEN** a participant opens a todo that has no recorded events and no comments
- **THEN** the section says there is no activity yet

### Requirement: Existing description history is kept
The system SHALL present every description change recorded before activity existed as a description edit in the activity, with its original author name, time, previous text and new text.

#### Scenario: Edit from before the upgrade
- **WHEN** a participant opens the activity of a todo whose description was edited before this change shipped
- **THEN** that edit appears with its original author, time and texts

### Requirement: Comment changes are recorded
The system SHALL record in a todo's activity when a comment is edited, with its earlier and new text, and when a comment is deleted, with who deleted it and whose comment it was. When a comment is deleted, the text in its earlier entries MUST be removed.

#### Scenario: Edited
- **WHEN** Sam edits their comment
- **THEN** the activity says Sam edited a comment, and both versions can be shown

#### Scenario: Deleted by the owner
- **WHEN** Lena deletes Sam's comment
- **THEN** the activity says to Sam that Lena deleted their comment, without its text

#### Scenario: History of a deleted comment
- **WHEN** a comment that was edited twice is deleted
- **THEN** no activity entry contains any of its versions

### Requirement: Subtasks are recorded on the parent
The system SHALL record in a todo's activity when a direct subtask is added to it, marked done, reopened or deleted, with the person responsible and the subtask's title at the time. Comments, edits and invites on a subtask SHALL appear only in the subtask's own activity.

#### Scenario: Added
- **WHEN** Sam adds "book flights" to "trip to Rome"
- **THEN** the trip's activity says Sam added "book flights"

#### Scenario: Finished
- **WHEN** Mia ticks "book flights"
- **THEN** the trip's activity says Mia finished "book flights"

#### Scenario: Deleted
- **WHEN** Lena deletes "book flights"
- **THEN** the trip's activity still says Lena deleted "book flights"

#### Scenario: Discussion stays inside
- **WHEN** Sam comments on "book flights"
- **THEN** nothing is added to the trip's timeline

### Requirement: Attachments are recorded
The system SHALL record in a todo's activity who attached and who removed an attachment. An attach entry SHALL show the name while the attachment exists. Once it is removed, the name MUST NOT remain in the activity.

#### Scenario: Attached
- **WHEN** Sam attaches "Budget 2027"
- **THEN** the activity says Sam attached "Budget 2027"

#### Scenario: Removed
- **WHEN** Lena removes it
- **THEN** the activity says Sam attached a file and Lena removed an attachment, and "Budget 2027" appears in neither

### Requirement: Comments only
When a todo has both comments and other activity, its screen SHALL offer showing all activity or only the comments. All is the default.

#### Scenario: Only the conversation
- **WHEN** a user selects comments only on a todo with comments and status changes
- **THEN** only the comments are listed, and selecting all activity brings the rest back

### Requirement: Shared pinning is recorded
The system SHALL record in a card's activity when a member pins or unpins it for everyone on a shared board with shared ordering enabled, saying who did it, and SHALL record it once per change. Pinning on a person's own board, which only they see, SHALL NOT be recorded.

#### Scenario: Pinned for everyone
- **WHEN** Sam pins a card on a shared board with shared ordering enabled
- **THEN** its activity says "Sam pinned this card", and Sam sees "You pinned this card"

#### Scenario: Unchanged
- **WHEN** Sam pins a card that is already pinned for everyone
- **THEN** no entry is added

#### Scenario: A personal pin
- **WHEN** Lena pins a card on her own board
- **THEN** nothing is added to its activity

### Requirement: Activity event icons and names
The system SHALL show an activity-type icon at the start of each activity event. A person's image or initials SHALL appear only immediately beside that person's displayed name, not in place of the event icon or detached from their name.

#### Scenario: An identifiable actor
- **WHEN** an activity event names a person
- **THEN** its leading icon indicates the event type and any image of that person is adjacent to their name

#### Scenario: An identifiable invitee
- **WHEN** an owner sees an invitee's name in an activity entry
- **THEN** any image of the invitee is adjacent to that name rather than at the end of the entry

#### Scenario: Name is not displayed
- **WHEN** an entry does not display a person's name
- **THEN** it does not display that person's image

#### Scenario: Localized word order
- **WHEN** an activity entry is shown in a right-to-left or differently ordered language
- **THEN** each image remains next to its associated name and the event icon remains distinct

### Requirement: Activity names do not expose addresses
The system SHALL identify people in activity by a display name rather than a full email address, using a generic description when no suitable name is available.

#### Scenario: Address used as a display name
- **WHEN** an actor's available display name is a full email address
- **THEN** the activity uses a generic name instead of exposing the address
