# subtasks Specification

## Purpose
Lets a todo be broken into parts that are todos themselves, at several levels, shown inside one another, shared with the same people, and optionally with someone who should see one part and nothing above it.

## Requirements

### Requirement: Add a subtask
The system SHALL let anyone who is on a todo add a subtask to it, with a title under the same rules as any todo. The person who adds it is its owner. A subtask can have subtasks of its own, down to 10 levels including the top-level todo.

#### Scenario: Member adds one
- **WHEN** Sam, a member of "trip to Rome", adds "book flights"
- **THEN** everyone on the trip sees it, and Sam owns it

#### Scenario: Subtask of a subtask
- **WHEN** Mia adds "compare prices" to "find a hotel", itself a subtask of the trip
- **THEN** "compare prices" appears inside "find a hotel"

#### Scenario: Invalid title
- **WHEN** a user submits an empty title or one over 200 characters
- **THEN** no subtask is created and a validation message is shown

#### Scenario: Too deep
- **WHEN** anyone requests a subtask of a todo on the tenth level, through the UI or directly
- **THEN** nothing is created

#### Scenario: Not on the parent
- **WHEN** a user who is not on a todo, including someone invited only to one of its subtasks, requests a subtask of it
- **THEN** nothing is created

### Requirement: Subtasks inside their parent
The system SHALL show a todo's direct subtasks on its screen, under the description and above the activity, one line each with a completion checkbox and the title, in the order they were added. Selecting the checkbox SHALL complete or reopen the subtask in place. Selecting the title SHALL open the subtask.

#### Scenario: Ticking
- **WHEN** Mia selects the checkbox of "book flights" inside the trip
- **THEN** it is marked done for everyone on it and crossed out, and the trip stays open on screen

#### Scenario: One level at a time
- **WHEN** a user opens the trip, and "find a hotel" has subtasks of its own
- **THEN** "find a hotel" is a line with its count, and its subtasks are shown after opening it

#### Scenario: Live
- **WHEN** Alaa has the parent open and Sam adds or ticks a subtask
- **THEN** Alaa sees the change within a few seconds

#### Scenario: What a line shows
- **WHEN** a subtask is in progress, has a due date and is assigned to Mia
- **THEN** its line shows ✍️, the date and Mia's photo

### Requirement: Adding and assigning from the parent
New subtasks SHALL be written in the same box as comments, which can be switched between the two. Each subtask line SHALL offer assigning that subtask to the people on it without opening it, and SHALL offer deleting it to those who can.

#### Scenario: From the comment box
- **WHEN** Sam switches the box to a subtask, types "book flights" and presses Enter
- **THEN** "book flights" is added as a subtask and no comment is posted

#### Scenario: Assigning from a line
- **WHEN** Alaa opens the assign control on the "book flights" line and ticks Mia
- **THEN** "book flights" is assigned to Mia and the parent stays open

### Requirement: Subtasks on a note
A board note SHALL list the todo's first four direct subtasks by title, each with a checkbox that completes or reopens it from the board, and say how many more there are. On the board a subtask assigned only to other people SHALL NOT be tickable. Selecting the note anywhere else, including a subtask's title, SHALL open the todo itself.

#### Scenario: Ticking from the board
- **WHEN** Sam ticks "book flights" on the trip's note
- **THEN** it is done, without the trip opening

### Requirement: Progress counts
A board note or subtask line for a todo with subtasks SHALL show how many of its direct subtasks are done out of how many it has. A todo with no subtasks SHALL show no count. Finishing subtasks MUST NOT change the status of the todo above them.

#### Scenario: Some done
- **WHEN** a todo has three subtasks and one is done
- **THEN** its note shows 1/3, announced as "1 of 3 subtasks done"

#### Scenario: Deeper subtasks
- **WHEN** one of those three has five subtasks of its own
- **THEN** the todo's note still shows 1/3

#### Scenario: All done
- **WHEN** the last open subtask of a todo is marked done
- **THEN** its note shows 3/3 and its own status is unchanged

### Requirement: Subtasks come first
A todo or subtask MUST NOT be marked done while any of its subtasks is not done, through the UI or directly. The UI SHALL say how many are left. When a subtask of a done todo is reopened, or a new one is added to it, the todo SHALL reopen, and so on upward.

#### Scenario: Ticked too early
- **WHEN** Sam ticks "trip to Rome" and two of its subtasks are open
- **THEN** it stays as it was and Sam is told to finish its 2 subtasks first

#### Scenario: All done
- **WHEN** every subtask of the trip is done and Sam ticks the trip
- **THEN** the trip is done

#### Scenario: Reopened underneath
- **WHEN** the trip is done and Mia reopens "compare prices", under "find a hotel"
- **THEN** "find a hotel" and the trip are no longer done

#### Scenario: Added later
- **WHEN** Mia adds a subtask to a done todo
- **THEN** the todo is no longer done

### Requirement: Navigating back from a subtask
When the viewer can see a subtask's parent, the subtask's screen SHALL name the parent, and its back control and Escape SHALL go up one level to it, while a click outside the note SHALL return to the board, except when the subtask was opened from its own note on the board. In that case, and when the viewer cannot see the parent, they SHALL return to the board.

#### Scenario: Up one level
- **WHEN** Alaa goes from the trip into "find a hotel" and then into "compare prices", and selects Back
- **THEN** "find a hotel" is shown

#### Scenario: Click outside
- **WHEN** Alaa is in "compare prices", two levels down, and clicks outside the note
- **THEN** the board is shown

#### Scenario: From a notification
- **WHEN** Sam opens "find a hotel" from a notification and selects Back
- **THEN** "trip to Rome" is shown

#### Scenario: From a pinned note
- **WHEN** Sam opens "find a hotel" from its pinned note on the board and selects Back
- **THEN** Sam's board is shown

#### Scenario: Guest
- **WHEN** Luca, invited only to "find a hotel", selects Back on it
- **THEN** his board is shown

#### Scenario: Unsaved input
- **WHEN** a user with a half-written comment on a subtask selects Back
- **THEN** they are asked whether to keep editing or discard, as on any todo

### Requirement: Who is on a subtask
A person SHALL be on a subtask if they joined it directly or are on its parent. They have the access a member has. Wherever another capability grants or does something for a todo's members, that SHALL include everyone on the todo by either route.

#### Scenario: From the top
- **WHEN** Mia joins "trip to Rome"
- **THEN** she is on every todo under it, at any depth, including ones added before she joined

#### Scenario: From the middle
- **WHEN** Luca joins "find a hotel"
- **THEN** he is on "find a hotel" and everything under it, including subtasks added later

#### Scenario: Nothing upward or sideways
- **WHEN** Luca requests "trip to Rome" or its other subtask "book flights", or their activity, comments or members, through the UI or directly
- **THEN** nothing is returned

#### Scenario: Comment reaches them
- **WHEN** Sam comments on "compare prices", under "find a hotel"
- **THEN** everyone else on it is notified, including Luca

### Requirement: Managing a subtask
A subtask's owner, and the owner of any todo above it, SHALL be able to rename it, set or clear its due date, delete it, and manage who is invited to it. Other people on it MUST NOT, through the UI or directly. Everyone on it SHALL be able to edit its description, comment, assign it, and start, complete or reopen it.

#### Scenario: Creator renames
- **WHEN** Sam renames a subtask Sam added
- **THEN** the new title is shown in its parent and on the subtask

#### Scenario: Owner from further up
- **WHEN** Alaa owns the trip, Sam added "find a hotel" to it and Mia added "compare prices" under that
- **THEN** Alaa can rename and delete "compare prices"

#### Scenario: Another member
- **WHEN** Mia sends a request to rename or delete Sam's "book flights"
- **THEN** the subtask is unchanged

### Requirement: Look of a subtask
A subtask SHALL have the color and paper of the top-level todo it is under, including after they are changed, and SHALL NOT offer its own choice of either.

#### Scenario: Recolored
- **WHEN** Alaa changes "trip to Rome" from yellow to blue
- **THEN** everything under it is blue

### Requirement: Inviting to a subtask
The system SHALL let people be invited to a single subtask, by email or by link, under the same rules as inviting people to a todo.

#### Scenario: Guest joins
- **WHEN** Luca accepts an invite to "find a hotel"
- **THEN** he can read it, comment on it, edit its description, tick it and add subtasks to it

#### Scenario: Already on it
- **WHEN** Sam, who is on the trip, is invited by email to one of its subtasks
- **THEN** no invite is created

### Requirement: Subtasks on the board
A subtask SHALL appear as a note on a person's board if and only if they are on the subtask and either cannot see its parent or have pinned the subtask. A pinned subtask SHALL remain a line inside its parent, and its note SHALL name the parent.

#### Scenario: Guest
- **WHEN** Luca has joined "find a hotel" and is not on the trip
- **THEN** "find a hotel" is a note on his board, and its own subtasks are lines inside it

#### Scenario: Not pinned
- **WHEN** Alaa, Sam or Mia open their boards and have pinned nothing
- **THEN** the trip is a note and nothing under it is

#### Scenario: Pinned
- **WHEN** Sam pins "compare prices", two levels down
- **THEN** it is a pinned note on Sam's board and still a line inside "find a hotel", and nobody else's board changes

#### Scenario: Ticked from either place
- **WHEN** Sam marks the pinned note done on the board
- **THEN** its line inside "find a hotel" is crossed out

#### Scenario: Guest later joins the top
- **WHEN** Luca joins "trip to Rome"
- **THEN** "find a hotel" leaves his board and is a line inside the trip

### Requirement: What is above stays hidden
The system MUST NOT reveal to a person who cannot see a subtask's parent that the subtask has a parent, or anything about the todos above it or beside it. This MUST hold for every response sent to that person, including direct requests to the backend, live updates, invite previews, notifications and emails.

#### Scenario: What the screen shows
- **WHEN** Luca opens "find a hotel"
- **THEN** it looks like any todo shared with him, with no parent named

#### Scenario: What the browser receives
- **WHEN** Luca's browser loads "find a hotel" or receives a live update about it or anything under it
- **THEN** no payload contains the trip's identifier or title

#### Scenario: Invite preview
- **WHEN** Luca opens an invite to "find a hotel" before accepting it
- **THEN** he sees that subtask's title and nothing about the trip

#### Scenario: Email
- **WHEN** Luca is emailed about a comment on "find a hotel"
- **THEN** the email names "find a hotel" and not "trip to Rome"

### Requirement: Warning before inviting to a todo that can grow
Before someone is invited to a todo or subtask, the system SHALL tell the inviter that the person will see its people, its comments and activity so far, and everything under it, including subtasks added later.

#### Scenario: Inviting to a subtask
- **WHEN** Alaa opens sharing on "find a hotel"
- **THEN** she is told that people she invites will see who is on it, what has been said so far, and anything added under it later

#### Scenario: Inviting to a todo with subtasks
- **WHEN** Alaa opens sharing on "trip to Rome", which has subtasks
- **THEN** she is told that people she invites will see all of its subtasks

### Requirement: Leaving or being removed
When a person leaves or is removed from a todo, they SHALL lose their access to everything under it, except subtasks they joined directly and what is under those. A person removed from a todo MUST NOT be able to join anything under it through an invite link.

#### Scenario: Removed from the top
- **WHEN** Alaa removes Sam from "trip to Rome"
- **THEN** Sam can no longer read or change anything under it

#### Scenario: Also invited further down
- **WHEN** Sam had joined "find a hotel" by invite, and is then removed from the trip
- **THEN** Sam keeps "find a hotel" and what is under it, now as a note on their board

#### Scenario: Removed person opens a link
- **WHEN** a person removed from the trip accepts the invite link of a subtask under it
- **THEN** they do not join and are told it is no longer available

### Requirement: A subtask outlives its creator's membership
When a person leaves or is removed from a todo, the subtasks they own under it SHALL stay where they are and pass to that todo's owner.

#### Scenario: Creator leaves
- **WHEN** Sam added "book flights" and later leaves the trip
- **THEN** "book flights" is still in the trip, with its comments, and Alaa owns it

### Requirement: Deleting a todo with subtasks
Deleting a todo SHALL delete everything under it, with their comments and activity. When it has subtasks, the confirmation SHALL say how many will be deleted with it, at all levels. People who were invited to a deleted subtask SHALL be notified as for any deleted todo.

#### Scenario: Confirmation
- **WHEN** Alaa chooses to delete the trip, which has three subtasks, one of which has two of its own
- **THEN** she is asked to confirm deleting it and its 5 subtasks

#### Scenario: Guest is told
- **WHEN** she confirms, and Luca was invited to "find a hotel"
- **THEN** Luca is notified that "find a hotel" was deleted, without any mention of the trip
