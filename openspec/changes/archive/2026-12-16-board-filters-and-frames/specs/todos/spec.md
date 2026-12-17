# Spec Delta

## MODIFIED Requirements

### Requirement: List own todos
The system SHALL show a signed-in user the todos they own and the todos shared with them that they accepted. They are shown as a board of sticky notes. Done todos are hidden unless the done filter is on. The todos the user pinned come first and the rest after, each newest first. A due date does not affect the order.
#### Scenario: Pinned and unpinned todos
- **WHEN** a user has pinned an older todo that is not done and opens their list
- **THEN** that todo appears above newer unpinned todos

#### Scenario: User has todos
- **WHEN** a user with several todos that are not done opens their list
- **THEN** all of them are shown, newest first, one note each with its title, any due date, and the owner's photo if it is someone else

#### Scenario: User has no todos
- **WHEN** a user with no todos opens their list
- **THEN** an empty state invites them to create one

#### Scenario: Accepted todo
- **WHEN** a user has accepted a todo shared by someone else
- **THEN** it appears in their list with the owner's photo left of the title, and the owner's name available to assistive technology

#### Scenario: Shared-out todo
- **WHEN** one or more people have joined a todo the user owns
- **THEN** it appears in the owner's list with the members' photos, abbreviated to a count when there are more than three

#### Scenario: Done todos
- **WHEN** a user with three done todos opens their list
- **THEN** those todos are not shown until the user selects the done filter

#### Scenario: Pinned and done
- **WHEN** a pinned todo is marked done
- **THEN** it leaves the board, and with the done filter on it is above the unpinned done todos

#### Scenario: Completing and reopening from the list
- **WHEN** a user uses a note's completion control
- **THEN** the todo is marked done or reopened without its screen opening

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
- **THEN** the note is shown crossed out before it leaves the board, and Undo stays reachable after it has gone


### Requirement: Note color and paper
Every todo SHALL have a color, one of yellow, pink, blue, green, orange or lilac, and a paper, one of plain, lined, grid or dotted. Its owner chooses both when creating it and can change either from the style control on the todo's screen, without entering edit mode. Everyone involved sees the same.

#### Scenario: Created without choosing
- **WHEN** a user creates a todo without touching the pickers
- **THEN** it is created on plain paper in the randomly chosen color the form was showing

#### Scenario: Choosing while creating
- **WHEN** a user selects pink and lined in the new-todo form
- **THEN** the form previews a pink lined note, and the created todo is pink and lined

#### Scenario: Changing later
- **WHEN** the owner selects blue on a todo's screen
- **THEN** the note is blue for the owner and for every member, without a reload

#### Scenario: Invalid value
- **WHEN** a request sets a color or paper outside the allowed values
- **THEN** nothing is saved

#### Scenario: Existing todos
- **WHEN** a user opens a todo created before notes had colors
- **THEN** it has one of the six colors and plain paper

### Requirement: Small screens
Every signed-in screen SHALL be usable on a viewport 375 CSS pixels wide, without horizontal scrolling. Controls for completing, creating and navigating SHALL be at least 44 by 44 CSS pixels. Compact controls, such as color and paper swatches and the buttons inside forms, MAY be smaller but MUST be at least 24 by 24.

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

#### Scenario: Compact controls on a phone
- **WHEN** the owner opens the style control on a todo at 375 pixels wide
- **THEN** all color, paper and frame choices fit on the screen without horizontal scrolling, each at least 24 by 24 pixels
