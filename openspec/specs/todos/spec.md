# todos Specification

## Purpose

Lets a signed-in user keep their own todos and track whether each one is open or done, privately to that user.

## Requirements

### Requirement: Create a todo
The system SHALL let a signed-in user create a todo with a required title of 1 to 200 characters after trimming whitespace. A new todo is owned by its creator, has the status `open` and is not pinned.

#### Scenario: Valid title
- **WHEN** a user submits the title "book the flights"
- **THEN** an `open` todo with that title appears in their list

#### Scenario: Empty title
- **WHEN** a user submits a title that is empty or only whitespace
- **THEN** no todo is created and a validation message is shown

#### Scenario: Title too long
- **WHEN** a user submits a title longer than 200 characters
- **THEN** no todo is created and a validation message is shown

### Requirement: Optional description
The system SHALL let the owner give a todo an optional plain-text description of up to 2000 characters, when creating or editing it, and SHALL let the owner clear it. An accepted recipient of the todo can edit or clear it under the same validation.

#### Scenario: Title only
- **WHEN** a user creates a todo without a description
- **THEN** the todo is created with no description

#### Scenario: With a description
- **WHEN** a user saves a todo with the description "Window seat, one checked bag"
- **THEN** that description is shown as plain text and persists after reload

#### Scenario: Description too long
- **WHEN** a user submits a description longer than 2000 characters
- **THEN** nothing is saved and a validation message is shown

#### Scenario: Clearing the description
- **WHEN** the owner removes the description from a todo and saves
- **THEN** the todo has no description

### Requirement: Optional due date
The system SHALL let the owner give a todo an optional due date, as a calendar day with no time, when creating or editing it, and SHALL let the owner clear it. Dates in the past are valid.

#### Scenario: With a due date
- **WHEN** a user saves a todo with the due date December 20
- **THEN** the list shows December 20 for that todo, regardless of the viewer's timezone

#### Scenario: Without a due date
- **WHEN** a user creates a todo without a due date
- **THEN** the todo is created and no date is shown for it

#### Scenario: Past due date
- **WHEN** the owner saves a due date earlier than today
- **THEN** the date is accepted

#### Scenario: Invalid due date
- **WHEN** a user submits a value that is not a valid calendar date
- **THEN** nothing is saved and a validation message is shown

#### Scenario: Clearing the due date
- **WHEN** the owner removes the due date from a todo and saves
- **THEN** the todo has no due date

### Requirement: Pin and unpin a todo
The system SHALL let a user pin and unpin any number of the todos they can access. A pin belongs to the user who made it and MUST NOT affect any other user's list. A pin lasts until that user unpins the todo or the todo is deleted.

#### Scenario: Pin
- **WHEN** a user pins a todo
- **THEN** it is shown as pinned and remains pinned after reload

#### Scenario: Unpin
- **WHEN** a user unpins a pinned todo
- **THEN** it returns to its place among the unpinned todos

#### Scenario: Completing a pinned todo
- **WHEN** a user marks a pinned todo as done
- **THEN** it stays pinned

#### Scenario: Deleting a pinned todo
- **WHEN** a pinned todo is deleted
- **THEN** its pins are removed with it

#### Scenario: Pinning an inaccessible todo
- **WHEN** user B tries to pin a todo owned by user A that B cannot access
- **THEN** no pin is created

#### Scenario: Another user's pins
- **WHEN** user B tries to read, create or remove a pin belonging to user A
- **THEN** no pin data is returned or changed

### Requirement: List own todos
The system SHALL show a signed-in user the todos they own and the todos shared with them that they accepted. They are shown as a board of sticky notes. Todos that are not done come first, and done todos are grouped in a collapsed "Done" section below them. Within each, the todos the user pinned come first and the rest after, each newest first. A due date does not affect the order.

#### Scenario: Pinned and unpinned todos
- **WHEN** a user has pinned an older todo that is not done and opens their list
- **THEN** that todo appears above newer unpinned todos

#### Scenario: User has todos
- **WHEN** a user with several todos that are not done opens their list
- **THEN** all of them are shown, newest first, one note each with its title, any due date and, unless it is `open`, its status

#### Scenario: User has no todos
- **WHEN** a user with no todos opens their list
- **THEN** an empty state invites them to create one

#### Scenario: Accepted todo
- **WHEN** a user has accepted a todo shared by someone else
- **THEN** it appears in their list, labelled with the owner's name

#### Scenario: Shared-out todo
- **WHEN** one or more people have joined a todo the user owns
- **THEN** it appears in the owner's list, labelled with the members' names, abbreviated to a count when they do not fit

#### Scenario: Done todos
- **WHEN** a user with three done todos opens their list
- **THEN** those todos are behind a collapsed "Done (3)" section below the rest, which the user can expand

#### Scenario: Pinned and done
- **WHEN** a pinned todo is marked done
- **THEN** it moves into the Done section, above the unpinned done todos

#### Scenario: Completing and reopening from the list
- **WHEN** a user uses a note's completion control
- **THEN** the todo is marked done or reopened without its screen opening

### Requirement: Edit a todo
The system SHALL let the owner change a todo's title, subject to the same validation as creation.

#### Scenario: Owner renames a todo
- **WHEN** the owner saves a new valid title
- **THEN** the new title is shown and persists after reload

#### Scenario: Invalid new title
- **WHEN** the owner saves an empty or too long title
- **THEN** the previous title is kept and a validation message is shown

### Requirement: Complete and reopen a todo
The system SHALL let the owner move a todo between the statuses `open` and `done` while it has no recipient. Status changes for a todo with a recipient follow the `todo-sharing` capability.

#### Scenario: Mark as done
- **WHEN** the owner marks an `open` todo as done
- **THEN** its status becomes `done` and persists after reload

#### Scenario: Reopen
- **WHEN** the owner reopens a `done` todo that has no recipient
- **THEN** its status becomes `open`

### Requirement: Delete a todo
The system SHALL let the owner permanently delete a todo after confirming the action.

#### Scenario: Confirmed deletion
- **WHEN** the owner chooses delete and confirms
- **THEN** the todo is removed from their list and does not return after reload

#### Scenario: Cancelled deletion
- **WHEN** the owner chooses delete and cancels the confirmation
- **THEN** the todo is unchanged

### Requirement: Todos are private to their owner
The system MUST NOT let a user read, change, or delete a todo owned by another user, except as granted by an accepted share or shown by a link preview under the `todo-sharing` capability. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Reading another user's todo
- **WHEN** user B requests a todo owned by user A, not shared with B, by its identifier
- **THEN** none of the todo's data is returned

#### Scenario: Changing another user's todo
- **WHEN** user B sends an update or delete for a todo owned by user A and not shared with B
- **THEN** the todo is unchanged

### Requirement: Todo screen
The system SHALL give each todo a screen at its own URL, showing its title, status, description, due date, people and description history. The actions on a todo other than completing and reopening SHALL be offered on this screen, limited to what the viewer's role allows.

#### Scenario: Open from the list
- **WHEN** a user selects a todo's row outside its completion control
- **THEN** that todo's screen opens and the address changes to that todo's URL

#### Scenario: Reload or bookmark
- **WHEN** a user involved in a todo loads its URL directly
- **THEN** that todo's screen is shown

#### Scenario: Owner actions
- **WHEN** the owner opens a todo's screen
- **THEN** they are offered pin or unpin, edit, people and delete

#### Scenario: Member actions
- **WHEN** a member opens a todo's screen
- **THEN** they are offered pin or unpin, edit description, leave, and Start while the status is `accepted`, and are not offered delete or inviting

#### Scenario: After deleting or leaving
- **WHEN** a user confirms deleting or leaving from a todo's screen
- **THEN** they are returned to their list

### Requirement: Unavailable todo
The system SHALL show the same "not available" screen, with a way back to the list, for a todo URL that the signed-in viewer cannot read, whether the todo was deleted, never existed or does not involve them.

#### Scenario: Deleted todo
- **WHEN** a user opens the URL of a todo that has been deleted
- **THEN** they see the "not available" screen

#### Scenario: Someone else's todo
- **WHEN** a user opens the URL of a todo they are not involved in
- **THEN** they see the same screen as for a deleted todo, with none of the todo's data

#### Scenario: Malformed URL
- **WHEN** a user opens a todo URL whose identifier is not valid
- **THEN** they see the same screen

### Requirement: Create from the list
The system SHALL offer creating a todo through an add button that stays reachable on the list, opening a form for the title, description and due date.

#### Scenario: Successful creation
- **WHEN** a user opens the form and submits a valid todo
- **THEN** the form closes and the todo appears in the list

#### Scenario: Validation failure
- **WHEN** the submitted todo fails validation
- **THEN** the form stays open with what they typed and the validation message

#### Scenario: Dismissed
- **WHEN** a user dismisses the form without submitting
- **THEN** no todo is created

### Requirement: Overdue todos
The system SHALL mark a due date as overdue when it is earlier than the viewer's current calendar day and the todo is not done. The marking MUST NOT rely on color alone.

#### Scenario: Past date
- **WHEN** a todo that is not done has a due date of yesterday
- **THEN** its row and its screen show the date marked as overdue

#### Scenario: Due today
- **WHEN** a todo's due date is the viewer's current day
- **THEN** it is not marked as overdue

#### Scenario: Done
- **WHEN** a todo with a past due date is done
- **THEN** it is not marked as overdue

### Requirement: Small screens
Every signed-in screen SHALL be usable on a viewport 375 CSS pixels wide, without horizontal scrolling and with primary controls at least 44 by 44 CSS pixels.

#### Scenario: List on a phone
- **WHEN** a user opens their list at 375 pixels wide
- **THEN** the page does not scroll horizontally, and each note's completion control and the add button are at least 44 by 44 pixels

#### Scenario: Todo on a phone
- **WHEN** a user opens a todo at 375 pixels wide
- **THEN** its screen covers the list and shows a control that returns to it

#### Scenario: Returning to a long list
- **WHEN** a user scrolls down their list, opens a todo and goes back
- **THEN** the list is at the same scroll position

#### Scenario: Board on a phone
- **WHEN** a user with several todos opens their board at 375 pixels wide
- **THEN** the notes are laid out in two columns

### Requirement: Wide screens
On a wide viewport, the system SHALL show an open todo as its note lifted over the dimmed board, centered, and SHALL return to the board when the note is dismissed.

#### Scenario: Desktop
- **WHEN** a user opens a todo on a desktop-width viewport
- **THEN** its note appears centered over the dimmed board, at that todo's URL

#### Scenario: Switching todos
- **WHEN** a user dismisses an open note and selects another
- **THEN** the other todo's note opens

#### Scenario: Dismissing
- **WHEN** a note is open and the user presses Escape, activates its close control or clicks the dimmed board
- **THEN** the note closes and the address returns to the list

### Requirement: Note color and paper
Every todo SHALL have a color, one of yellow, pink, blue, green, orange or lilac, and a paper, one of plain, lined, grid or dotted. Its owner chooses both when creating or editing it, and everyone involved sees the same.

#### Scenario: Created without choosing
- **WHEN** a user creates a todo without touching the pickers
- **THEN** it is created on plain paper in the randomly chosen color the form was showing

#### Scenario: Choosing while creating
- **WHEN** a user selects pink and lined in the new-todo form
- **THEN** the form previews a pink lined note, and the created todo is pink and lined

#### Scenario: Changing later
- **WHEN** the owner edits a todo and selects blue
- **THEN** the note is blue for the owner and for every member, without a reload

#### Scenario: Invalid value
- **WHEN** a request sets a color or paper outside the allowed values
- **THEN** nothing is saved

#### Scenario: Existing todos
- **WHEN** a user opens a todo created before notes had colors
- **THEN** it has one of the six colors and plain paper

### Requirement: Board presentation
Each note SHALL keep the same slight tilt across reloads and live updates, and a pinned note SHALL show a pushpin. Color and paper MUST NOT be the only way any state is conveyed.

#### Scenario: Live update
- **WHEN** another person's change refreshes the board
- **THEN** no existing note changes its tilt

#### Scenario: Pinned
- **WHEN** a user pins a todo
- **THEN** its note shows a pushpin that is also announced to assistive technology

#### Scenario: State without color
- **WHEN** a todo is overdue or done
- **THEN** its note says "Overdue" or shows the title crossed out, whatever its color

### Requirement: Undo a completion
After a user marks a todo done, the system SHALL offer Undo for a few seconds. Undo SHALL return the todo to the status it had immediately before, including `in_progress`, and MUST be accepted only from the person who completed it, shortly after, and only while nothing else has changed its status.

#### Scenario: Mis-tap on work in progress
- **WHEN** a member marks an `in_progress` todo done and selects Undo
- **THEN** the todo is `in_progress` again

#### Scenario: Someone else
- **WHEN** a different person requests an undo of that completion
- **THEN** the todo stays `done`

#### Scenario: Too late
- **WHEN** an undo is requested more than 30 seconds after the completion
- **THEN** the todo stays `done`

#### Scenario: Changed in between
- **WHEN** someone reopens the todo before the completer selects Undo
- **THEN** the undo changes nothing

#### Scenario: Visible feedback
- **WHEN** a user marks a note done on the board
- **THEN** the note is shown crossed out before it moves into Done, and Undo stays reachable after it has moved
