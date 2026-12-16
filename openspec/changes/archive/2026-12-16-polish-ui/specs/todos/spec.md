# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
