# Proposal

## Why

On the new-note form the look of the note (color, paper, size, frame) sits at the very bottom behind a collapsed "Colors, paper and frame" row. The note is drawn in that look, so choosing it is the first thing a person does, yet it is the last thing they find.

## What Changes

- One look button in the top row of the new-note form, to the right of the todo/note choice behind a divider: a small sticky note showing the chosen color, paper, size and frame, with a brush overlapping its corner. An existing note's style button becomes the same icon, in the same place.
- One white look panel for both: colors and sizes on one row, then papers, then all frames on the same grid. It pops up from below on a phone, like the existing note's menu did.
- Tapping outside the panel, or Escape, closes only the panel, not the form.
- The new-note close button lines up with the top row and stays above a corner frame.
- The form of an existing todo keeps no pickers of its own.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `todos`: "Writing a new todo on its note" says where the look controls are.

## Impact

`src/app/_components/todo-form.tsx` (layout only), `e2e/shared-board-presentation.spec.ts` (opens the toggle), docs/features.md. No data, API or message changes.
