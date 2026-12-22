# Spec Delta

## MODIFIED Requirements

### Requirement: Explicitly submitted forms wait safely
When a note form is submitted, the system SHALL close it at once, save in the background, and keep the app usable. Submitted work MUST stay visible at full opacity with a syncing cue until the save and confirming refresh complete—both new cards on the board and edits across the open note and board. Repeat submission of the same form MUST NOT be possible while its save runs. Other forms keep their own rules and stay independent.

#### Scenario: A note is being saved
- **WHEN** Lena submits a new note and its save has not finished
- **THEN** the form closes, a crisp tile with her note and a syncing cue appears on the board, and the board stays usable while it saves

#### Scenario: The save finishes
- **WHEN** the new note's save succeeds
- **THEN** the tile becomes the saved note without a visible jump and the syncing cue clears

#### Scenario: An edit is being saved
- **WHEN** Sam submits an edit of a note's text and the save has not finished
- **THEN** the editor closes and the note shows the edited text while the save runs

#### Scenario: Closing an edited card before its save finishes
- **WHEN** Sam edits a card's title (or description, due date, style, pin, or kind) and closes the card back to the board before the save or refresh completes
- **THEN** the board shows the updated card immediately at full opacity with a syncing cue, without fading the board, and clears the syncing cue once the save and refresh finish

#### Scenario: Reopening a dirty card before its save finishes
- **WHEN** Sam reopens a card whose edit or card-level update is still syncing
- **THEN** the opened card shows the pending updated values rather than flashing the previous saved values

#### Scenario: Another form is independent
- **WHEN** an invitation form is saving
- **THEN** an unrelated form remains usable

#### Scenario: Another save proceeds
- **WHEN** a form's save is stalled and the person submits an unrelated form
- **THEN** the second save can complete without waiting for the first

#### Scenario: The submission fails
- **WHEN** a note's save fails after its form has closed
- **THEN** the new-note tile goes away or the dirty card reverts to what it was, the save activity note shows the failure, and Recover draft reopens the form with the submitted values

#### Scenario: Authentication is unavailable before sending
- **WHEN** a form is submitted without a valid access token available to send the save
- **THEN** no save is sent, the authentication problem is shown, and the open form keeps its editable values
