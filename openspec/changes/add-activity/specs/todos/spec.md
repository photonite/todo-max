# Spec Delta

## ADDED Requirements

### Requirement: Edit in place
The system SHALL let a user edit a todo's text on its note, in place of the text being edited, without opening another screen or dialog. The owner can edit the title, description and due date together; a member can edit the description.

#### Scenario: Owner edits
- **WHEN** the owner selects the edit control on a todo's screen
- **THEN** the title, description and due date become editable on the note, with Save and Cancel

#### Scenario: Member edits
- **WHEN** a member selects the edit control
- **THEN** only the description becomes editable

#### Scenario: Cancel
- **WHEN** a user changes the text and selects Cancel
- **THEN** the todo is unchanged and is shown as before

### Requirement: Due date picker
The system SHALL let the owner choose a due date from a calendar that opens as a popup, with shortcuts for today, tomorrow and next week, and clear it from the same popup.

#### Scenario: Pick a day
- **WHEN** the owner opens the picker and selects a day
- **THEN** the popup closes and that day is shown as the due date to be saved

#### Scenario: Shortcut
- **WHEN** the owner selects "Tomorrow"
- **THEN** the due date to be saved is the day after their current calendar day

#### Scenario: Clear
- **WHEN** the owner opens the picker for a todo with a due date and selects "Clear"
- **THEN** the todo will be saved with no due date

#### Scenario: Wide screen
- **WHEN** the picker is opened on a desktop-width viewport
- **THEN** it appears next to the due date, within the viewport

#### Scenario: Phone
- **WHEN** the picker is opened on a phone-width viewport
- **THEN** it appears as a sheet from the bottom of the screen

### Requirement: Description author
The system SHALL show a todo's description with the photo of the person who last edited it, or of the owner if it has never been edited, named on hover and to assistive technology.

#### Scenario: Description edited by a member
- **WHEN** Sam was the last to edit a todo's description and Alaa opens its screen
- **THEN** Sam's photo is shown to the left of the description, named "Last edited by Sam"

#### Scenario: Description never edited
- **WHEN** a participant opens a todo whose description is as the owner first wrote it
- **THEN** the owner's photo is shown to the left of the description

### Requirement: Due date display
The system SHALL show a due date with a calendar icon. On a note it SHALL be aligned to the right of the completion control's row, and on the todo's screen it SHALL be on the same line as the people's photos, vertically aligned with them.

#### Scenario: On the board
- **WHEN** a todo has a due date
- **THEN** its note shows the date with a calendar icon at the right of the completion control's row

#### Scenario: On the todo screen
- **WHEN** a participant opens a todo with a due date
- **THEN** the date is shown with a calendar icon, level with the people's photos

### Requirement: People on a board note
A note SHALL show the owner's photo to the left of its title, and the photos of the other members, apart from the viewer, beside its completion control. Who a todo is from or shared with SHALL be conveyed by these photos, and remain available as text to assistive technology.

#### Scenario: Own todo
- **WHEN** a user sees one of their own todos on the board
- **THEN** their photo is to the left of its title

#### Scenario: Accepted todo
- **WHEN** a user sees a todo they accepted from Alaa
- **THEN** Alaa's photo is to the left of its title, and no "From Alaa" text is printed

### Requirement: Icons for status and sharing state
A note SHALL NOT print its status or sharing state as text. It SHALL show `accepted` as 🤝, `in_progress` as ✍️, waiting for someone to join as ⏳ and a declined invite as 🚫, each with its meaning as a tooltip and as text for assistive technology.

#### Scenario: Status icon
- **WHEN** a member has started a todo
- **THEN** its note shows ✍️, with "In progress" as the tooltip, and no status text

#### Scenario: Waiting for someone
- **WHEN** the owner has invited someone to a todo and nobody has joined yet
- **THEN** its note shows ⏳, with "Waiting for someone to join" as the tooltip

#### Scenario: Accepted and not started
- **WHEN** someone has joined a todo and nobody has started it
- **THEN** its note shows 🤝, with "Accepted" as the tooltip

## MODIFIED Requirements

### Requirement: Todo screen
The system SHALL give each todo a screen at its own URL, showing its title with the completion control, its description, due date, people and activity. Its status SHALL be available to assistive technology and is otherwise conveyed by the completion control and the activity. The actions on a todo other than completing and reopening SHALL be offered on this screen, limited to what the viewer's role allows.

#### Scenario: Open from the list
- **WHEN** a user selects a todo's row outside its completion control
- **THEN** that todo's screen opens and the address changes to that todo's URL

#### Scenario: Reload or bookmark
- **WHEN** a user involved in a todo loads its URL directly
- **THEN** that todo's screen is shown

#### Scenario: Owner actions
- **WHEN** the owner opens a todo's screen
- **THEN** they are offered pin or unpin, edit, share, color and paper, and delete

#### Scenario: Member actions
- **WHEN** a member opens a todo's screen
- **THEN** they are offered pin or unpin, edit description, leave, and Start while the status is `accepted`, and are not offered delete, inviting, or color and paper

#### Scenario: After deleting or leaving
- **WHEN** a user confirms deleting or leaving from a todo's screen
- **THEN** they are returned to their list

### Requirement: Note color and paper
Every todo SHALL have a color, one of yellow, pink, blue, green, orange or lilac, and a paper, one of plain, lined, grid or dotted. Its owner chooses both when creating it and can change either from the todo's screen, without entering edit mode. Everyone involved sees the same.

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
- **WHEN** the owner opens a todo at 375 pixels wide
- **THEN** all color and paper choices and the delete control fit on one line, each at least 24 by 24 pixels

### Requirement: List own todos
The system SHALL show a signed-in user the todos they own and the todos shared with them that they accepted. They are shown as a board of sticky notes. Todos that are not done come first, and done todos are grouped in a collapsed "Done" section below them. Within each, the todos the user pinned come first and the rest after, each newest first. A due date does not affect the order.
#### Scenario: Pinned and unpinned todos
- **WHEN** a user has pinned an older todo that is not done and opens their list
- **THEN** that todo appears above newer unpinned todos

#### Scenario: User has todos
- **WHEN** a user with several todos that are not done opens their list
- **THEN** all of them are shown, newest first, one note each with its owner's photo, its title and any due date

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
- **THEN** those todos are behind a collapsed "Done (3)" section below the rest, which the user can expand

#### Scenario: Pinned and done
- **WHEN** a pinned todo is marked done
- **THEN** it moves into the Done section, above the unpinned done todos

#### Scenario: Completing and reopening from the list
- **WHEN** a user uses a note's completion control
- **THEN** the todo is marked done or reopened without its screen opening
