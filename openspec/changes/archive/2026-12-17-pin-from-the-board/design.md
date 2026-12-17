# Design

## Context

Pins are per person (`todo_pins`), and the `setPinned` action already pins or unpins a note and keeps the custom order right. The board's pushpin (`data-testid="pushpin"`) is drawn on pinned notes and ignores the pointer. Dropping across the pinned line already shows a message with Undo from `bricks.tsx`, which restores the order and the pin. Dragging starts from anywhere on a note, and taped or framed notes draw their tape or sticker at the top center. See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- Pin or unpin with one click on the board, reachable by keyboard, without opening the note and without starting a drag.
- Reuse the existing action and the existing message with Undo.

**Non-Goals:**
- A change to the pin button inside the open note.
- Any database change.

## Decisions

- **Two buttons, one place.** The pushpin on a pinned note and the pin button on an unpinned note sit at the same spot, the center of the top border, so the gesture is the same either way. The unpinned one is a faint ghost pin shown on hover and on keyboard focus (`focus-visible`).
- **Invisible on touch.** There is no hover on a touch screen, and a pin drawn on every note is clutter. The pin button is there but not drawn: only a faint, transparent reddish ellipse just inside the top border marks the spot, and the pin appears and presses down, with the ellipse brighter, while it is pressed. The tap area is about 40px and sits above the note, so it does not cover the title or the note itself. The open note's button stays, and the pushpin on a pinned note is always drawn.
- **Hit area.** The button is about 28px and extends a little above the note, where nothing else is, so it does not cover the title. On notes with tape or a sticker at the top center the ghost pin sits above the edge and the tape is left alone.
- **No drag, no open.** The button stops pointer events from reaching the note's drag listeners and its link, so a press neither opens the note nor starts a drag.
- **Shared message.** The message with Undo moves into a small shared piece used by the drop and by the buttons, so a pin from the board and a pin by dropping look and behave the same. Undo restores the pin and the order that were saved before.
- **Where it goes.** A note pinned from the board goes to the end of the pinned notes, as `setPinned` already does, and the board's live re-layout slides it there.

## Risks / Trade-offs

- A button that is not drawn is easy to miss, especially on touch, so the open note's button stays and the ghost pin gets a tooltip ("Pin").
- The top center is also where dragging and tape live. Stopping the pointer events on the button limits this to a 28px spot.
- Unpinning a pinned subtask takes it off the board with one click, which the message and Undo cover.

## Open Questions

None.
