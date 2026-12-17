# board-ordering Specification Delta

## Purpose
Lets a person choose how their board is ordered, and arrange the notes by hand in an order that is theirs and is kept.

## ADDED Requirements

### Requirement: Sort the board
The system SHALL let a user sort their board by newest, oldest, due date, title or custom. Newest is the default. Sorting by due date SHALL put the soonest date first and notes without a date last, and sorting by title SHALL be alphabetical without regard to case. The chosen sort SHALL be remembered for the user and apply on every device.

#### Scenario: Soonest due date first
- **WHEN** a user sorts by due date
- **THEN** notes are shown soonest date first, and notes with no due date come last

#### Scenario: The sort is remembered
- **WHEN** a user sorts by title, closes the app and opens it again
- **THEN** the board is still sorted by title

#### Scenario: A person who never chose
- **WHEN** a user who never chose a sort opens their board
- **THEN** it is sorted newest first

### Requirement: Pinned notes stay first
The system SHALL show a user's pinned notes before their unpinned notes in every sort, custom order included.

#### Scenario: Pinned in every sort
- **WHEN** a user has pinned an old note and sorts by title
- **THEN** the pinned note is shown first, and the other notes follow in title order

### Requirement: Custom order
The system SHALL let a user arrange their notes by dragging them, with a mouse, by pressing and holding on a touch screen, or with the keyboard. The arrangement SHALL be saved for that user alone, SHALL NOT change what anyone else sees, and SHALL be kept when the user switches to another sort and back. Dragging a note SHALL switch the sort to custom.

#### Scenario: Dragging reorders
- **WHEN** a user drags a note before another unpinned note
- **THEN** it takes that place, the sort is custom, and the order is the same after a reload

#### Scenario: Kept across sorts
- **WHEN** a user arranges their notes, sorts by title and then chooses custom again
- **THEN** their arrangement is shown as they left it

#### Scenario: Only the person's own
- **WHEN** one user rearranges a note they share with another
- **THEN** the other user's board is not changed

#### Scenario: By keyboard
- **WHEN** a user focuses a note and moves it with the arrow keys
- **THEN** it moves one place, and the new order is saved

### Requirement: Dragging while sorted another way
The system SHALL, when a note is dragged while the board is sorted another way, save the order the drag showed as the user's custom order, so that what they see when they drop is what is kept.

#### Scenario: Dragged while sorted another way
- **WHEN** a user sorts by title and drags one note
- **THEN** the board shows custom order, which is the title order with that note moved

### Requirement: Dragging stays on its side of the line
The system SHALL, by default, not let a pinned note be placed after an unpinned note, or an unpinned note before a pinned one. While a note is dragged over the other side of the line, no note SHALL move to make room, a banner and the dragged note SHALL show that it cannot go there, and letting go SHALL put it back where it was.

#### Scenario: An unpinned note over a pinned one
- **WHEN** a user drags an unpinned note over a pinned note
- **THEN** no other note moves, the dragged note shows it cannot go there, and letting go leaves the order as it was

### Requirement: Pin and unpin by dropping
The system SHALL let a user choose, with a pin button next to the sort button (in the sort menu on a phone), that dropping a note across the pinned line pins or unpins it instead, and SHALL remember the choice for them. While a note is dragged over the other side of the line a banner SHALL say that dropping will pin or unpin it. A subtask that is on the board only because it is pinned SHALL say that it will leave the board.

#### Scenario: Dropped among the pinned
- **WHEN** a user who chose this drags an unpinned note over a pinned one and lets go
- **THEN** the note is pinned and sits among the pinned notes

#### Scenario: Dropped among the rest
- **WHEN** a user who chose this drags a pinned note over an unpinned one and lets go
- **THEN** the note is unpinned and sits among the unpinned notes

#### Scenario: A subtask leaving the board
- **WHEN** a user who chose this drags a pinned subtask over an unpinned note
- **THEN** it says it will leave the board, and dropping unpins it

### Requirement: Undo a pin made by dropping
The system SHALL say when a drop pinned or unpinned a note, offer Undo and a way to close the message, and SHALL remove the message when another drag begins. Undo SHALL put back both the pin and the order.

#### Scenario: Undo
- **WHEN** a user presses Undo after a drop that pinned a note
- **THEN** the note is unpinned and the order is as it was before

### Requirement: New, pinned and removed notes in custom order
The system SHALL place a note a user has not arranged yet at the top of the unpinned notes in custom order. A note that is pinned SHALL join the pinned notes at the end of the arranged ones, and a note that is unpinned SHALL go back to not being arranged, before the arranged unpinned notes. Deleting a note, or leaving one, SHALL NOT change the order of the others.

#### Scenario: A new note
- **WHEN** a user in custom order creates a note
- **THEN** it is the first of the unpinned notes

#### Scenario: Nothing else moves
- **WHEN** a note is deleted
- **THEN** the remaining notes keep their relative order

### Requirement: Dragging shows the result
The system SHALL, while a note is dragged, take it out of its place so the others close the gap, make room for it where it would land and show a shadow there, and SHALL give the same order when it is dropped. Taking it back to its original place and dropping it there SHALL change nothing.

#### Scenario: Back where it was
- **WHEN** a user drags a note away and back to its own place and lets go
- **THEN** the order is unchanged

### Requirement: Dragging only without filters
The system SHALL allow dragging only while no filter is on, so that no note moves relative to notes the user cannot see.

#### Scenario: A filter is on
- **WHEN** a user has a filter on
- **THEN** notes cannot be dragged, and the sort menu is still available

### Requirement: Order is private
The system SHALL let a user read and change only their own custom order and sort choice.

#### Scenario: Someone else's order
- **WHEN** a user asks for another user's order
- **THEN** nothing is returned, and a write to it is refused
