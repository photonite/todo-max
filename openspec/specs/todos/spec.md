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
The system SHALL show a signed-in user the todos they own and the todos shared with them that they accepted, with the todos they pinned first and the rest after, each group newest first. A due date does not affect the order.

#### Scenario: Pinned and unpinned todos
- **WHEN** a user has pinned an older todo and opens their list
- **THEN** that todo appears above newer unpinned todos

#### Scenario: User has todos
- **WHEN** a user with several todos opens their list
- **THEN** all of their todos are shown, newest first, each with its status

#### Scenario: User has no todos
- **WHEN** a user with no todos opens their list
- **THEN** an empty state invites them to create one

#### Scenario: Accepted todo
- **WHEN** a user has accepted a todo shared by someone else
- **THEN** it appears in their list, labelled with the owner's name

#### Scenario: Shared-out todo
- **WHEN** one or more people have joined a todo the user owns
- **THEN** it appears in the owner's list, labelled with the members' names, abbreviated to a count when they do not fit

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
