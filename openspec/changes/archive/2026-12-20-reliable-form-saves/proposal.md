# Proposal

## Why

Forms can remain editable or disappear while their changes are still being saved, leaving people unsure what happened and risking lost input. A consistent pending state should protect submitted values without trapping someone on a slow operation.

## What Changes

- Lock explicitly submitted forms against edits and duplicate submissions while their operation is pending; keep automatic-save controls responsive and show that saving is in progress.
- When someone tries to leave a form with work in progress, offer to stay or confirm leaving without waiting; continue the operation and show its status elsewhere in the app.
- Report failures and let the person recover the submitted draft after leaving; preserve existing validation and unsaved-change behavior.
- Keep newer automatic-save choices from being overwritten by earlier requests.
- Before signing out or switching accounts with work pending, warn that its status and recovery may be lost and ask for confirmation.

## Capabilities

### New Capabilities

- `form-operations`: Pending form operations, in-app leave confirmation, continued status, and recovery of failed drafts.

### Modified Capabilities

- `todos`: Distinguish discarding an unsubmitted draft from leaving while a submitted operation continues.

## Impact

- Note, board, comment, invitation, attachment, and other data-changing form flows; inline automatic board editing; sheet dismissal and in-app navigation.
- Shared server-side mutation logic and narrowly scoped endpoints, including authorization, validation, and CSRF protections.
- Cookie-free authenticated requests for tracked saves; ordinary session refresh and existing authentication cookies remain unchanged.
- Shared operation tracking, status and recovery UI, localization, and focused asynchronous interaction tests.
- Browser close, reload, and recovery across sessions are outside this change. Session races from other page or authentication responses, including overlapping account changes, are not addressed.
