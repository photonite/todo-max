# Spec Delta

## MODIFIED Requirements

### Requirement: Explicitly submitted forms wait safely
When a note form is submitted, the system SHALL close it at once and carry on saving in the background, show that the save is in progress, and keep the rest of the app usable. What was submitted MUST stay visible while it saves: a new note as a placeholder tile on the board, an edit as the edited text on the note. A repeat submission of the same form MUST NOT be possible while its save runs. Other forms keep their own rules and stay independent.

#### Scenario: A note is being saved
- **WHEN** Lena submits a new note and its save has not finished
- **THEN** the form closes, a placeholder tile with her note appears on the board marked as saving, and the board can be used while it saves

#### Scenario: The save finishes
- **WHEN** the new note's save succeeds
- **THEN** the placeholder becomes the saved note without a visible jump

#### Scenario: An edit is being saved
- **WHEN** Sam submits an edit of a note's text and the save has not finished
- **THEN** the editor closes and the note shows the edited text while the save runs

#### Scenario: Another form is independent
- **WHEN** an invitation form is saving
- **THEN** an unrelated form remains usable

#### Scenario: Another save proceeds
- **WHEN** a form's save is stalled and the person submits an unrelated form
- **THEN** the second save can complete without waiting for the first

#### Scenario: The submission fails
- **WHEN** a note's save fails after its form has closed
- **THEN** the placeholder goes away or the note returns to what it was, the save activity note shows the failure, and Recover draft reopens the form with the submitted values

#### Scenario: Authentication is unavailable before sending
- **WHEN** a form is submitted without a valid access token available to send the save
- **THEN** no save is sent, the authentication problem is shown, and the open form keeps its editable values
