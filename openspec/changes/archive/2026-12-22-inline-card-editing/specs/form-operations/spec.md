# Spec Delta

## MODIFIED Requirements

### Requirement: Explicitly submitted forms wait safely
When a note form for an existing card is submitted, the system SHALL close it at once, save in the background, and keep the app usable. A submitted draft for a new card closes the same way, and its card opens on its own screen at once. Submitted work MUST stay visible at full opacity with a syncing cue until the save and confirming refresh complete—both new cards on the board and edits across the open note and board. Repeat submission of the same form MUST NOT be possible while its save runs. Other forms keep their own rules and stay independent. A card's own fields are not submitted this way; they save as described in "Card fields save where they are edited".

#### Scenario: A note is being saved
- **WHEN** Lena submits a note form and its save has not finished
- **THEN** the form closes, a crisp tile with her note and a syncing cue appears on the board, and the board stays usable while it saves

#### Scenario: The save finishes
- **WHEN** the note's save succeeds
- **THEN** the tile becomes the saved note without a visible jump and the syncing cue clears

#### Scenario: An edit is being saved
- **WHEN** Sam changes a card's text or style and the save has not finished
- **THEN** the card shows the change at once with a syncing cue while the save runs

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
- **WHEN** a note form's save fails after it has closed
- **THEN** the tile goes away or the card reverts to what it was, the save activity note shows the failure, and Recover draft reopens the form with the submitted values

#### Scenario: Authentication is unavailable before sending
- **WHEN** a form is submitted without a valid access token available to send the save
- **THEN** no save is sent, the authentication problem is shown, and the open form keeps its editable values

## ADDED Requirements

### Requirement: Card fields save where they are edited
A card's title, description and due date SHALL each save on their own when the person leaves the field, or presses Enter in the title, with the card staying open and the edited value shown at once, as for any card edit. A field SHALL NOT be saved when its value is unchanged. A later edit of the same field SHALL NOT be overwritten by an earlier save still running.

#### Scenario: A field is saving
- **WHEN** Sam changes a card's title, presses Enter and the save has not finished
- **THEN** every other part of the card stays usable

#### Scenario: Two quick edits
- **WHEN** Sam changes a title twice before the first save finishes
- **THEN** the final saved title is the second one

### Requirement: A failed field save keeps what was typed
When a card field's save fails or conflicts with another person's edit, the system SHALL keep the person's text in that field, say what happened on that field only, and offer to retry or recover. Other fields and parts of the card SHALL stay usable.

#### Scenario: The save fails
- **WHEN** a description's save fails
- **THEN** the description keeps what the person typed, the failure is shown on the description, and they can retry or recover it

#### Scenario: Someone else edited the description
- **WHEN** Lena leaves a description that Sam saved a newer version of in the meantime
- **THEN** Lena's text is kept, the conflict is shown on the description, and neither version is lost without her choosing

#### Scenario: Another field is unaffected
- **WHEN** the description's save fails
- **THEN** the title and due date can still be edited and saved

### Requirement: A draft card is created by its submission
A draft card SHALL be created by its submission, with Enter in the title or its submit control, and by nothing before it; leaving a field SHALL NOT create it. Dismissing a draft SHALL create nothing. A submitted draft SHALL close at once, its card SHALL open on its own screen drawn from what was written, with bars only for the parts still loading, and the note SHALL show on the board while it saves.

#### Scenario: Leaving the title
- **WHEN** a person moves from a draft's title to its description
- **THEN** no card is created

#### Scenario: Dismissing a draft
- **WHEN** a person dismisses a draft they have not submitted
- **THEN** no card is created

#### Scenario: The card opens at once
- **WHEN** a person submits a draft and the save is slow
- **THEN** the card's screen is open straight away with the title, description, due date and look they wrote, without bars standing in for content, and its panels appear when the save lands

#### Scenario: The save fails
- **WHEN** a draft's save fails after its card has opened
- **THEN** the save activity note shows the failure and Recover draft reopens the draft with what was written
