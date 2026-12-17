## ADDED Requirements

### Requirement: Pin and unpin from the board
The system SHALL let a user unpin a pinned note by clicking the pushpin on it, and pin an unpinned note by clicking a pin button at the center of its top border. The pin button SHALL be shown on hover or keyboard focus, SHALL work on touch screens, and SHALL be reachable with the keyboard. Pressing either SHALL NOT open the note or start a drag.

#### Scenario: Unpin by the pushpin
- **WHEN** a user clicks the pushpin on a pinned note
- **THEN** the note is unpinned and moves among the unpinned notes

#### Scenario: Pin from the top border
- **WHEN** a user moves the pointer over an unpinned note and clicks the pin button at the center of its top border
- **THEN** the note is pinned and moves among the pinned notes

#### Scenario: On a touch screen
- **WHEN** a user on a touch screen taps at the center of the top border of an unpinned note
- **THEN** the note is pinned, and before the tap only a faint reddish ellipse on the inside of the top border, not a pin, marked the spot

#### Scenario: By keyboard
- **WHEN** a user focuses the pin button of a note and presses Enter or Space
- **THEN** the note is pinned or unpinned, and the note does not open

#### Scenario: No drag, no open
- **WHEN** a user presses and holds a pin button and moves
- **THEN** no drag starts and the note does not open

### Requirement: Say when a pin changed from the board
The system SHALL, when a note is pinned or unpinned from the board, say so with the same message as a pin made by dropping, offering Undo and a way to close it. Unpinning a subtask that is on the board only because it is pinned SHALL say that it left the board.

#### Scenario: Undo from the board
- **WHEN** a user presses Undo after pinning a note from the board
- **THEN** the note is unpinned and the order is as it was

#### Scenario: A subtask leaves the board
- **WHEN** a user unpins a pinned subtask from the board
- **THEN** the message says it left the board, and Undo brings it back
