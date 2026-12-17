# Tasks

## 1. The pin button on the board

- [x] 1.1 Make the pushpin on a pinned note a button that unpins, with the name "Unpin <title>" and a tooltip
- [x] 1.2 Add the ghost pin button at the top center of an unpinned note, shown on hover and keyboard focus and drawn only while pressed on touch devices, named "Pin <title>"
- [x] 1.3 Stop pointer and click events on both buttons so a press neither opens the note nor starts a drag, and keep them reachable by keyboard

## 2. The message

- [x] 2.1 Move the message with Undo and close into a piece shared by dropping and the buttons
- [x] 2.2 Show it for a pin or unpin from the board, with the "left the board" wording for a pinned subtask, and make Undo restore the pin and the order

## 3. Checks

- [x] 3.1 Browser checks: pin and unpin by click, by keyboard, no drag or open on press, Undo, a subtask leaving the board, a taped note
- [x] 3.2 Run `check.sh full`, then `openspec validate pin-from-the-board --strict`
