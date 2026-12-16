# Spec Delta

## ADDED Requirements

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
- **THEN** the page does not scroll horizontally, and each row's completion control and the add button are at least 44 by 44 pixels

#### Scenario: Todo on a phone
- **WHEN** a user opens a todo at 375 pixels wide
- **THEN** its screen covers the list and shows a control that returns to it

#### Scenario: Returning to a long list
- **WHEN** a user scrolls down their list, opens a todo and goes back
- **THEN** the list is at the same scroll position

### Requirement: Wide screens
On a viewport with room for both, the system SHALL show an open todo's screen as a panel beside the list.

#### Scenario: Desktop
- **WHEN** a user opens a todo on a desktop-width viewport
- **THEN** the todo's screen appears beside the list and the list remains usable

#### Scenario: Switching todos
- **WHEN** a todo's panel is open and the user selects another row
- **THEN** the panel shows the other todo

## MODIFIED Requirements

### Requirement: List own todos
The system SHALL show a signed-in user the todos they own and the todos shared with them that they accepted. Todos that are not done come first, and done todos are grouped in a collapsed "Done" section below them. Within each, the todos the user pinned come first and the rest after, each newest first. A due date does not affect the order.

#### Scenario: Pinned and unpinned todos
- **WHEN** a user has pinned an older todo that is not done and opens their list
- **THEN** that todo appears above newer unpinned todos

#### Scenario: User has todos
- **WHEN** a user with several todos that are not done opens their list
- **THEN** all of them are shown, newest first, one row each with its title, any due date and, unless it is `open`, its status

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
- **WHEN** a user uses a row's completion control
- **THEN** the todo is marked done or reopened without its screen opening
