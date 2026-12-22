# Spec Delta

## MODIFIED Requirements

### Requirement: Todo screen
The system SHALL give each todo a screen at its own URL, showing its title with the completion control, its description, due date, people and activity. Its status SHALL be available to assistive technology and is otherwise conveyed by the completion control and the activity. The actions on a todo other than completing and reopening SHALL be offered on this screen, limited to what the viewer's role allows. The title, description and due date are edited on the screen itself, in place.

#### Scenario: Open from the list
- **WHEN** a user selects a todo's row outside its completion control
- **THEN** that todo's screen opens and the address changes to that todo's URL

#### Scenario: Reload or bookmark
- **WHEN** a user involved in a todo loads its URL directly
- **THEN** that todo's screen is shown

#### Scenario: Owner actions
- **WHEN** the owner opens a todo's screen
- **THEN** they are offered pin or unpin, share, color and paper, and delete, and can edit its title, description and due date in place

#### Scenario: Member actions
- **WHEN** a member opens a todo's screen
- **THEN** they are offered pin or unpin, leave, and Start while the status is `accepted`, and can edit its title, description and due date in place, and are not offered delete, inviting, or color and paper

#### Scenario: After deleting or leaving
- **WHEN** a user confirms deleting or leaving from a todo's screen
- **THEN** they are returned to their list

### Requirement: Writing a new todo on its note
The draft for a new card SHALL be drawn as the sticky note it will become, in the color and paper currently chosen. The note's look SHALL be chosen in the look panel, opened from one icon button in the top row of the draft or of the saved card.

#### Scenario: Choosing a look while writing
- **WHEN** a user picks pink and lined while writing a new todo
- **THEN** the note they are writing on becomes pink lined paper
- **AND** the saved todo has that color and paper

## ADDED Requirements

### Requirement: Create from the list as a draft
The system SHALL offer creating a card through a control drawn as a pad of sticky notes in the list's header, which stays in view as the list scrolls. It SHALL offer a todo and a note. Choosing one SHALL open a draft of that card, written on the sticky note it will become, in the pad's top sheet color, with the title focused. The draft creates the card when it is submitted with Enter in the title or by its submit control; the card then opens at once on its own screen, drawn from what was written and with bars only for the parts still loading, where it can be shared, given attachments and given subtasks as soon as it is saved. Nothing is saved before that.

#### Scenario: Successful creation
- **WHEN** a user types a valid title in a draft and presses Enter
- **THEN** the card's own screen opens at once with what they wrote, and sharing, attachments and subtasks are available when the save lands

#### Scenario: Empty title
- **WHEN** a user submits a draft whose title is empty or only whitespace
- **THEN** nothing is created and the draft stays open with a validation message

#### Scenario: Title too long
- **WHEN** a user submits a title longer than 200 characters
- **THEN** nothing is created and a validation message is shown on the draft

#### Scenario: Leaving the title
- **WHEN** a user moves from the title to the description of a draft
- **THEN** nothing is created yet

#### Scenario: Description and due date first
- **WHEN** a user types a description and picks a due date in a draft and then submits the title
- **THEN** the card is created with that title, description and due date

#### Scenario: The save fails
- **WHEN** the card's save fails
- **THEN** the failure is shown in the save activity, with Recover draft to reopen what was written

#### Scenario: Dismissed
- **WHEN** a user dismisses a draft that was never submitted
- **THEN** no card is created

#### Scenario: Before the card exists
- **WHEN** a draft is open
- **THEN** it says that sharing, attachments and subtasks come once the card is created

#### Scenario: Long list
- **WHEN** a user has scrolled to the bottom of a long list
- **THEN** the pad is still in view and opens a draft

#### Scenario: Next color
- **WHEN** the pad's top sheet is pink and a user opens it and submits without choosing a color
- **THEN** the new todo is pink

#### Scenario: Reduced motion
- **WHEN** a user who prefers reduced motion presses the pad
- **THEN** the draft opens without the tear-off animation

#### Scenario: Choosing a note
- **WHEN** a user presses the pad and chooses a note
- **THEN** the draft has no due date, and the card created is a note

### Requirement: Edit a field in place
The system SHALL let a user edit a card's title, description and due date on its note, without opening another screen or dialog and without an edit mode. Selecting a field makes only that field editable; it saves when the user leaves it or presses Enter in a title, and Escape puts back what it held. Anyone on the card can edit all three fields; a viewer who cannot sees plain text with no way to edit. A field being edited SHALL look exactly like the text it replaces, with no border, background or outline, with the same font, size and lines, and with the caret where the user selected it.

#### Scenario: Edit the title
- **WHEN** a member selects a todo's title, changes it and presses Enter
- **THEN** the new title is shown on the note and persists after reload, and the description and due date are untouched

#### Scenario: Edit the description
- **WHEN** a user selects the description, changes it and selects elsewhere
- **THEN** the new description is saved and shown

#### Scenario: Escape
- **WHEN** a user changes a field and presses Escape
- **THEN** the field shows what it held before and nothing is saved

#### Scenario: Same lines, caret where clicked
- **WHEN** a user selects a long title or a description of several lines partway along
- **THEN** the field has the same lines and size as the shown text, adds no border or background, and the caret is where they selected

#### Scenario: Nothing changed
- **WHEN** a user selects a field and leaves it without changing it
- **THEN** no save is made

#### Scenario: Invalid title
- **WHEN** a user empties a title or makes it longer than 200 characters and leaves it
- **THEN** the previous title is kept and a validation message is shown on the title

#### Scenario: Cannot edit
- **WHEN** a user who is not on the card can read it
- **THEN** its title, description and due date are shown as plain text with no edit control

## REMOVED Requirements

### Requirement: No way back while editing
**Reason**: Editing no longer takes over the screen. Fields are edited in place, so there is no editing mode that hides the rest of the todo.
**Migration**: None. The back control, people, attachments, subtasks, comments and activity stay on screen while a field is edited, and half typed text in a comment or subtask is untouched by editing a field.

### Requirement: Create from the list
**Reason**: Creating a card no longer opens a form; it opens the card's own screen as a draft.
**Migration**: See "Create from the list as a draft".

### Requirement: Edit in place
**Reason**: Whole-card editing with Save and Cancel is replaced by editing each field where it is.
**Migration**: See "Edit a field in place".
