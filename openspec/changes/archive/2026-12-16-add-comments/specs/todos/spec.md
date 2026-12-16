# Spec Delta

## MODIFIED Requirements

### Requirement: Due date display
The system SHALL show a due date with an icon. On a note it SHALL be the icon and the date alone, on one line with the completion control and aligned to the right, with a warning icon in place of the calendar when overdue and the words "Due" or "Overdue" available to assistive technology. On the todo's screen it SHALL be on the same line as the people's photos, vertically aligned with them.

#### Scenario: On the board
- **WHEN** a todo has a due date
- **THEN** its note shows a calendar icon and the date at the right of the completion control's row, on the same line, however narrow the note is

#### Scenario: Overdue on the board
- **WHEN** a todo that is not done has a due date in the past
- **THEN** its note shows a warning icon with the date, and a screen reader announces that it is overdue

#### Scenario: On the todo screen
- **WHEN** a participant opens a todo with a due date
- **THEN** the date is shown with a calendar icon, level with the people's photos

## ADDED Requirements

### Requirement: Closing a todo
Closing a todo's screen with its back control, Escape or a click outside the note SHALL put away every form open in it. If closing would discard something the user has entered and not saved, the system SHALL ask first, offering to keep editing or to discard. Leaving with the browser's back button SHALL NOT discard unsaved input. The note SHALL animate out, unless the user has asked for reduced motion.

#### Scenario: Nothing entered
- **WHEN** a user opens the edit form, changes nothing and closes the todo
- **THEN** the todo closes without asking, and the form is closed when they open it again

#### Scenario: Unsaved changes
- **WHEN** a user has typed part of a comment, changed the description or typed an invite address, and closes the todo
- **THEN** they are asked whether to keep editing or discard

#### Scenario: Keep editing
- **WHEN** the user chooses to keep editing
- **THEN** the todo stays open with what they entered

#### Scenario: Discard
- **WHEN** the user chooses to discard
- **THEN** the todo closes, nothing is saved, and the forms are closed and empty when they open it again

#### Scenario: Browser back
- **WHEN** a user with a half-written comment leaves with the browser's back button and returns to the todo
- **THEN** the comment is still there
