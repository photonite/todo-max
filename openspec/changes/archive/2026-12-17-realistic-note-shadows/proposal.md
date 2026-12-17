# Proposal

## Why

Notes sit on the board with the same shadow whether or not anything touches them, so nothing on the board feels like it can be picked up. Layered shading and a peeling corner were tried and rejected on the real board, and so was a stronger shadow at rest. What reads well is the plain resting note that rises, with a real drop shadow, when it is touched.

## What Changes

- A note keeps its current resting shadow.
- When a note on the board is hovered, focused with the keyboard or carried while dragging, it throws a drop shadow, straight down from the middle of its bottom edge: sharp near the note and softer and wider farther away, wide and deep as if the note is raised, and not showing above it.
- In dark mode that shadow is stronger so it stays visible on the dark board.
- Under reduced motion the shadow still changes, without animation.
- Nothing is added to the paper: no gradient, no curled corner, no per-note variation, no resting-shadow change.

## Capabilities

### New Capabilities
- `note-depth`: how a note on the board lifts when touched: its drop shadow, in both color modes, without animation when motion is reduced.

### Modified Capabilities

## Impact

- Note styles in `src/app/globals.css`, the board note and the carried copy it drags.
- No change to data, the database or behavior.
