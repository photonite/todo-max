# Proposal

## Why

A note can be pinned or unpinned only from inside the open note. On the board the pushpin is just a picture, so changing a pin takes opening the note, finding the pin button and closing it again.

## What Changes

- The pushpin on a pinned note becomes a button: clicking it unpins the note.
- An unpinned note gets a pin button at the center of its top border, shown when the pointer is over the note or the button has keyboard focus, and, on a touch screen where there is no hover, not drawn, with only a faint, transparent reddish ellipse just inside the top border to show where to tap, and drawn while it is pressed: pressing it pins the note.
- Pinning or unpinning from the board says so with the same message and Undo that dropping a note across the pinned line already gives.
- Pressing either button never opens the note and never starts a drag.
- The pin button inside the open note stays as it is.

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities
- `board-ordering`: pinned notes can be pinned and unpinned from the board itself, not only from the open note.

## Impact

- `src/app/_components/todo-row.tsx` (the pin on the note), `bricks.tsx` (the shared message with Undo), the existing `setPinned` action (no change to it).
- No database change.
