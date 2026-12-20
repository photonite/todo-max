# Proposal

## Why

Saving a note keeps its form open, with its fields locked, until the server answers, and for a new note that form covers the board. So a slow save stops the person from doing anything else. Deleting a note is already instant and sent in the background; saving should feel the same.

## What Changes

- Submitting a new note closes its form at once. A placeholder tile for the note appears on the board in a "saving" look and settles when the server answers. If the save fails the placeholder goes away and the save activity note offers Recover draft, which reopens the form with what was written.
- Submitting an edit closes the editor at once and the note shows the edited text while the save runs. If the save fails, the note returns to what it was and the save activity note offers Recover draft.
- The rest of the board stays usable while any of this runs.

## Capabilities

### New Capabilities

### Modified Capabilities
- `form-operations`: an explicitly submitted note form no longer holds the screen while it saves.

## Impact

- `src/app/_components/todo-form.tsx`, `new-todo.tsx`, `todo-screen.tsx`: close on submit, with the draft kept by the save.
- A small store of notes being saved, and a placeholder tile drawn in the board's grid (`bricks.tsx`, `todo-row.tsx` or a new component).
- `globals.css` for the saving look; messages in en/es/ar if the tile needs a label.
- Tests and the `note-style-instant`-style e2e for a slow save.
