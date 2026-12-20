# Spec Delta

## MODIFIED Requirements

### Requirement: Pending work stays visible after leaving
After a person confirms leaving, the app SHALL continue to indicate each pending operation until its outcome is known. Its result SHALL remain understandable without returning to the form. Pending operations SHALL be summarised as a compact indicator showing a loader and the number of pending saves, placed on the left of the screen in every language, and shown only once a save has been pending for more than 400 milliseconds. When every operation has succeeded and none needs attention, the indicator SHALL disappear and finished operations SHALL be dropped.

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
