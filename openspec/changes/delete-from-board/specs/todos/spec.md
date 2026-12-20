# Spec Delta

## ADDED Requirements

### Requirement: Delete from the board
The owner SHALL be able to delete a todo from its tile on the board after confirming in place, and SHALL be able to undo it for a few seconds. The deletion MUST only be carried out when the undo window ends or the person leaves, and a todo that is not theirs MUST offer Leave instead of Delete.

#### Scenario: Confirmed
- **WHEN** Lena presses delete on "old receipts" and confirms on the tile
- **THEN** the note disappears from the board at once and a Deleted toast with Undo appears

#### Scenario: Undo
- **WHEN** Lena selects Undo before the toast ends
- **THEN** the note returns to the board unchanged, with its comments, subtasks and attachments

#### Scenario: The toast ends
- **WHEN** the undo window ends without Undo
- **THEN** the note is permanently deleted and does not return after reload

#### Scenario: Leaving the page
- **WHEN** Lena closes the tab during the undo window
- **THEN** the deletion is still carried out

#### Scenario: Cancelled
- **WHEN** Lena opens the confirmation and cancels
- **THEN** the note is unchanged

#### Scenario: Not the owner
- **WHEN** Sam is a member of a note owned by Ana
- **THEN** the tile offers Leave instead of Delete

#### Scenario: Other people
- **WHEN** Lena deletes a shared note
- **THEN** other people on the board see it vanish when the deletion is carried out, not during the undo window

#### Scenario: By keyboard and touch
- **WHEN** a person uses the keyboard or touch
- **THEN** delete, confirm, cancel and undo can all be reached and used
