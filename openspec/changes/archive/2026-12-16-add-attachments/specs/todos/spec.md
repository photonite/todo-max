# Spec Delta

## MODIFIED Requirements

### Requirement: Optional due date
The system SHALL let anyone on a todo give it an optional due date, as a calendar day with no time, when creating or editing it, and SHALL let them clear it. Dates in the past are valid.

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

### Requirement: Edit in place
The system SHALL let a user edit a todo's text on its note, in place of the text being edited, without opening another screen or dialog. Anyone on the todo can edit the title, description and due date together.

#### Scenario: Owner edits
- **WHEN** the owner selects the edit control on a todo's screen
- **THEN** the title, description and due date become editable on the note, with Save and Cancel

#### Scenario: Member edits
- **WHEN** a member selects the edit control
- **THEN** the title, description and due date become editable on the note, with Save and Cancel

#### Scenario: Cancel
- **WHEN** a user changes the text and selects Cancel
- **THEN** the todo is unchanged and is shown as before

### Requirement: Due date picker
The system SHALL let anyone on a todo choose a due date from a calendar that opens as a popup, with shortcuts for today, tomorrow and next week, and clear it from the same popup.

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
