# form-operations Specification

## Purpose

Keeps form operations understandable and protects a person's work while changes are being saved.

## Requirements

### Requirement: Explicitly submitted forms wait safely
While an explicit form submission is pending, the system SHALL prevent edits and repeat submissions to that form and show that the operation is in progress. Unrelated parts of the app SHALL remain usable.

#### Scenario: A note is being saved
- **WHEN** a person submits a note and its save has not finished
- **THEN** its fields and style choices cannot be changed, it cannot be submitted again, and a saving indication is shown

#### Scenario: Another form is independent
- **WHEN** an invitation form is saving
- **THEN** an unrelated form remains usable

#### Scenario: Another save proceeds
- **WHEN** a form's save is stalled and the person submits an unrelated form
- **THEN** the second save can complete without waiting for the first

#### Scenario: The submission fails
- **WHEN** a pending submission fails while its form remains open
- **THEN** the error is shown, the submitted values are kept, and the form becomes editable again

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

### Requirement: Confirm leaving pending work
When a person attempts to leave an in-app form or editor while its operation is pending, the system SHALL offer to stay or confirm leaving without waiting. The confirmation SHALL explain that the operation continues.

#### Scenario: Stay with a pending save
- **WHEN** a person tries to close a saving form and chooses to stay
- **THEN** the form remains open and its operation continues

#### Scenario: Leave with a pending save
- **WHEN** a person tries to leave a saving form and confirms leaving
- **THEN** the form closes or navigation continues without canceling the operation

#### Scenario: Alternate dismissal
- **WHEN** a person presses Escape, clicks a backdrop, or uses an in-app navigation control to leave a pending form
- **THEN** the same choice to stay or confirm leaving is offered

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
