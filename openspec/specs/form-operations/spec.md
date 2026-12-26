# form-operations Specification

## Purpose

Keeps form operations understandable and protects a person's work while changes are being saved.

## Requirements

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

### Requirement: Automatic saves remain responsive
While an automatic save is pending, the system SHALL show a saving indication and keep its editable controls usable. Later choices by the same person for the same setting SHALL NOT be overwritten by earlier automatic saves.

#### Scenario: Changing board styles quickly
- **WHEN** a person changes a board's color twice before the first save finishes
- **THEN** they can make the second choice immediately, see that saving is in progress, and the final saved color is the later choice

#### Scenario: A later choice fails
- **WHEN** a later automatic-save choice fails
- **THEN** the person is told the choice was not saved and can recover or retry that choice

#### Scenario: Instant note and assignment actions
- **WHEN** a person pins, starts, changes kind, moves boards, toggles assignments, removes an email suggestion, or opens notifications
- **THEN** the UI reflects the change immediately without disabling the control while saving in the background, and reverts cleanly if the newest save fails

### Requirement: Confirm leaving unsaved drafts
When a person attempts to leave an in-app form or editor with unsaved changes, the system SHALL offer to keep editing or discard the draft, drawn as a pink paper sticky note with the app's handwritten title and buttons. Closing a form whose save is already in progress without unsaved changes SHALL proceed immediately without asking, while the save continues in the background.

#### Scenario: Stay with an unsaved draft
- **WHEN** a person tries to close a form with unsaved changes and chooses to keep editing
- **THEN** the form remains open with their changes

#### Scenario: Leave while a save is pending
- **WHEN** a person closes a form, presses Escape, clicks a backdrop, or navigates away while a save is pending and there are no unsaved changes
- **THEN** the form closes immediately without a confirmation dialog and the save continues in the background

#### Scenario: Discard an unsaved draft
- **WHEN** a person confirms discarding an unsaved draft
- **THEN** the form closes and the unsubmitted draft is discarded

### Requirement: Pending work stays visible after leaving
After a person leaves a pending operation, the app SHALL continue to indicate each pending operation until its outcome is known. Its result SHALL remain understandable without returning to the form. Pending operations SHALL be summarised as a compact indicator showing a loader and the number of pending saves, placed on the left of the screen in every language, and shown only once a save has been pending for more than 400 milliseconds. When every operation has succeeded and none needs attention, the indicator SHALL disappear and finished operations SHALL be dropped.

#### Scenario: Save succeeds after leaving
- **WHEN** a person leaves a pending save and it later succeeds
- **THEN** the saving indication ends and the saved change is reflected without forcing them back to the form

#### Scenario: Board leave succeeds in the background
- **WHEN** a person leaves a pending board-leave form and the operation succeeds while that board is still displayed
- **THEN** the current URL shows an unavailable-board screen with a way to open the default board, without automatically navigating away

#### Scenario: Visiting an inaccessible board
- **WHEN** a person visits an inaccessible board URL
- **THEN** the current URL shows an unavailable-board screen with a way to open the default board, without automatically navigating away

#### Scenario: Several operations
- **WHEN** a person leaves more than one operation pending
- **THEN** the indicator shows how many are pending and keeps each one's status distinguishable when opened until each outcome is known

#### Scenario: An invitation link is unavailable after leaving
- **WHEN** an invitation completes after its form closes and its link was not delivered
- **THEN** the app explains that the invitation may need to be withdrawn and recreated, without retaining its generated link

#### Scenario: An invitation outcome is unknown
- **WHEN** an invitation's outcome is unknown after its form closes
- **THEN** the app reports the uncertainty and asks the person to check the invitation before deciding what to do, without automatically retrying

#### Scenario: A quick save
- **WHEN** a save finishes successfully within 400 milliseconds
- **THEN** no indicator appears

#### Scenario: A slower save
- **WHEN** a save is still pending after 400 milliseconds
- **THEN** a loader with the number of pending saves appears on the left, and it disappears once all saves have succeeded

#### Scenario: Right-to-left languages
- **WHEN** the language is Arabic
- **THEN** the indicator stays on the left of the screen

### Requirement: Recover failed work after leaving
If an operation fails after the person leaves, the app SHALL surface the failure with a message and offer recovery of the submitted draft or unsaved automatic choice until it is discarded or the current account session ends. A failed or uncertain operation SHALL keep the indicator visible as a warning with a count until each one is resolved.

#### Scenario: Failed note creation
- **WHEN** a person leaves a pending new-note save and it fails
- **THEN** they are notified and can reopen a draft containing its title, description, due date, kind, and chosen appearance

#### Scenario: Failed action without a draft
- **WHEN** an operation with no editable draft fails after the person leaves
- **THEN** the app reports the failure and identifies the operation

#### Scenario: Retry only after failure
- **WHEN** a person recovers a failed draft
- **THEN** it is not resubmitted until they choose to do so

#### Scenario: A failure is announced
- **WHEN** any save fails
- **THEN** the indicator becomes a warning, a message names what failed, and Retry, Recover or Discard stay available until the person acts

### Requirement: Confirm account changes during pending work
Before signing out or switching accounts with work pending, the app SHALL warn that the outcome and draft recovery may be lost and require confirmation. It MUST NOT expose one account's pending work or drafts to another account.

#### Scenario: Switch accounts while saving
- **WHEN** a person switches accounts while a save is pending and confirms the warning
- **THEN** the account switch proceeds and the previous account's operation details and drafts are not shown to the new account

#### Scenario: Stay signed in
- **WHEN** a person declines the warning
- **THEN** the current account remains active and its pending work continues

#### Scenario: Sign out while a save is stalled
- **WHEN** a person confirms signing out while a save is stalled
- **THEN** sign-out can proceed without waiting for that save

#### Scenario: An earlier response arrives after switching accounts
- **WHEN** a save started under one account finishes after the person signs out or switches accounts
- **THEN** its response cannot restore the earlier session or change the current account

### Requirement: Unsure and failed saves always offer a way forward
Every entry in the Save activity panel that is failed or of unknown outcome SHALL offer a way forward and a way to dismiss it. An operation that is safe to repeat SHALL offer Try again, which runs it again as the same operation. Any other operation SHALL offer Check, which refreshes what is shown without repeating it. The actions MUST be icons with accessible names and tooltips, MUST be reachable by keyboard and touch, and the panel MUST be drawn in the app's own paper-note style.

#### Scenario: Safe to repeat
- **WHEN** Lena's delete of "old receipts" gets no answer
- **THEN** its entry says it may have gone through and offers Try again and Dismiss

#### Scenario: Trying again succeeds
- **WHEN** Lena selects Try again and it is saved
- **THEN** the entry goes away and the board shows the result

#### Scenario: Not safe to repeat
- **WHEN** Sam's new comment gets no answer
- **THEN** its entry offers Check and Dismiss and does not offer Try again

#### Scenario: Check
- **WHEN** Sam selects Check
- **THEN** the data on the screen is refreshed so Sam can see whether the comment is there, and the entry stays until Sam dismisses it

#### Scenario: Always dismissible
- **WHEN** an entry is failed or of unknown outcome
- **THEN** Dismiss is available on it

#### Scenario: Plain words
- **WHEN** an entry is of unknown outcome
- **THEN** it says in one plain sentence that no answer came and the change may have gone through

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
A draft card SHALL be created by its submission, with Enter in the title or its submit control, and by nothing before it; leaving a field SHALL NOT create it. Dismissing a draft SHALL create nothing. A submitted draft SHALL close at once and the note SHALL show on the board while it saves. Its card SHALL open on its own screen, drawn from what was written, only when the person submitted it to open.

#### Scenario: Leaving the title
- **WHEN** a person moves from a draft's title to its description
- **THEN** no card is created

#### Scenario: Dismissing a draft
- **WHEN** a person dismisses a draft they have not submitted
- **THEN** no card is created

#### Scenario: Enter stays on the board
- **WHEN** a person presses Enter in a draft's title, or uses its submit control
- **THEN** the draft closes, the note shows on the board while it saves, and the board stays open

#### Scenario: The card opens at once
- **WHEN** a person submits a draft to open it and the save is slow
- **THEN** the card's screen is open straight away with the title, description, due date and look they wrote, without bars standing in for content, and its panels appear when the save lands

#### Scenario: A draft that cannot be saved
- **WHEN** a person submits a draft with no title, by any of its ways of submitting
- **THEN** the draft stays open with the reason and nothing is created

#### Scenario: The save fails
- **WHEN** a draft's save fails, whether or not its card was opened
- **THEN** the save activity note shows the failure and Recover draft reopens the draft with what was written

### Requirement: A submitted draft can make room for another
A draft SHALL be submittable to write another card, with Cmd or Ctrl and Enter in any of its fields or a control for it. The card SHALL be created as for any submission, and the same sheet SHALL stay open as a fresh draft: empty fields, no due date, the look of the next note on the pad, the kind kept, and the title focused. A save landing or failing for an earlier card SHALL NOT close or change the fresh draft, and a fresh draft left empty SHALL close without asking.

#### Scenario: Write another
- **WHEN** Lena types "Buy milk" and presses Cmd+Enter
- **THEN** "Buy milk" is on the board while it saves, and the sheet shows an empty draft of the same kind, in a new color, with the title focused

#### Scenario: Earlier save lands
- **WHEN** Lena has started typing a second card and the first card's save lands
- **THEN** the second draft is unchanged and still open

#### Scenario: Earlier save fails
- **WHEN** the first card's save fails while Lena writes a second
- **THEN** the save activity note shows the failure and Lena's second draft is unchanged

#### Scenario: Done writing
- **WHEN** Lena has written another card and then closes the empty fresh draft
- **THEN** it closes without asking and no extra card is created

#### Scenario: Not saveable
- **WHEN** Lena presses Cmd+Enter on a draft with no title
- **THEN** the draft stays open with the reason and nothing is created
