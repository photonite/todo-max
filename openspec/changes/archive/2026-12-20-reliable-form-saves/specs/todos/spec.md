# Spec Delta

## MODIFIED Requirements

### Requirement: Closing a todo
Closing a todo's screen with its back control, Escape or a click outside the note SHALL put away every form open in it. If closing would discard something the user has entered and not saved, the system SHALL ask first, offering to keep editing or to discard. If an operation is pending, leaving SHALL follow the confirmation, continued status, and recovery requirements of `form-operations`; leaving does not cancel the submitted operation. Leaving with the browser's back button SHALL NOT discard unsaved input. The note SHALL animate out, unless the user has asked for reduced motion.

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
- **WHEN** the user chooses to discard an unsubmitted draft and no operation is pending
- **THEN** the todo closes, nothing is saved, and the forms are closed and empty when they open it again

#### Scenario: Browser back
- **WHEN** a user with a half-written comment leaves with the browser's back button and returns to the todo
- **THEN** the comment is still there

#### Scenario: Leave during a submitted save
- **WHEN** a user confirms leaving a todo while a submitted edit is still saving
- **THEN** the save continues, its status remains visible, and the draft can be recovered if it fails
