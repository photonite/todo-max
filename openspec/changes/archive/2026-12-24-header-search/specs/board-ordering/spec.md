# Spec Delta

## MODIFIED Requirements

### Requirement: Pin and unpin by dropping
The system SHALL pin or unpin a note when it is dropped across the pinned line, for every user, with no choice to turn it off. While a note is dragged over the other side of the line a banner SHALL say that dropping will pin or unpin it. A subtask that is on the board only because it is pinned SHALL say that it will leave the board.

#### Scenario: Dropped among the pinned
- **WHEN** a user drags an unpinned note over a pinned one and lets go
- **THEN** the note is pinned and sits among the pinned notes

#### Scenario: Dropped among the rest
- **WHEN** a user drags a pinned note over an unpinned one and lets go
- **THEN** the note is unpinned and sits among the unpinned notes

#### Scenario: A subtask leaving the board
- **WHEN** a user drags a pinned subtask over an unpinned note
- **THEN** it says it will leave the board, and dropping unpins it

#### Scenario: No pin button
- **WHEN** a user looks at the header or the sort menu, on any screen size
- **THEN** there is no button or choice for what dropping across the pinned line does

#### Scenario: A user who had chosen to block
- **WHEN** a user who had earlier chosen that dropping across the line is blocked drags an unpinned note over a pinned one and lets go
- **THEN** the note is pinned

### Requirement: Dragging only without filters
The system SHALL allow dragging only while no filter is on and no search text is typed, so that no note moves relative to notes the user cannot see.

#### Scenario: A filter is on
- **WHEN** a user has a filter on
- **THEN** notes cannot be dragged, and the sort menu is still available

#### Scenario: Searching
- **WHEN** a user has typed text in the board search
- **THEN** notes cannot be dragged

## REMOVED Requirements

### Requirement: Dragging stays on its side of the line
**Reason**: Dropping across the pinned line now always pins or unpins; there is no blocked mode to keep a note on its side.
**Migration**: None for users: the saved "block" choice is ignored and every user gets pin-by-dropping. The stored preference stays unread until it is dropped.
