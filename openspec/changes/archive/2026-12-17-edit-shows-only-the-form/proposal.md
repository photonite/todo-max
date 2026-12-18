## Why

While a note is being edited, the people, attachments, subtasks, comments and activity under it compete with the form. Editing should be one thing on screen until it is saved or discarded.

## What Changes

- While a todo or subtask is being edited, everything else of it is hidden: the due date and people row, the people panel, attachments, subtasks, the timeline, and the style, move and delete controls. They return when the edit is saved or cancelled, with anything half typed in them kept.

## Capabilities

### Modified Capabilities
- `todos`: "No way back while editing" becomes "Only the form shows while editing".

## Impact

- `src/app/_components/todo-screen.tsx` only; no data or API changes.
