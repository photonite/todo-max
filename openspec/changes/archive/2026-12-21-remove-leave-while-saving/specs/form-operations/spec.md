# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Confirm leaving pending work`
- TO: `### Requirement: Confirm leaving unsaved drafts`

## MODIFIED Requirements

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
