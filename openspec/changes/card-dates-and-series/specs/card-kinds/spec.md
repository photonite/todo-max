# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: A note has no status and no due date`
- TO: `### Requirement: A note has a date but no status`

## MODIFIED Requirements

### Requirement: A note has a date but no status
A note SHALL have no status. It SHALL show no checkbox and no completion control, and SHALL never be done, open, in progress or overdue. A note SHALL be able to have a date, with an optional time, chosen and shown as a todo's due date is, but never called due or marked overdue. It SHALL NOT be assigned to anyone. A note's text, title, description, color, paper, frame and size, its pin, its place on a board and its order SHALL work as a todo's do.

#### Scenario: No checkbox
- **WHEN** a note is on the board
- **THEN** it shows no checkbox and no status

#### Scenario: A dated note
- **WHEN** Lena gives the note "standup" the date 12 January
- **THEN** the note shows a calendar icon and 12 January, and is not called due

#### Scenario: Past date
- **WHEN** a note's date is last week
- **THEN** it shows its date and is not marked overdue

#### Scenario: Not assignable
- **WHEN** a person looks for a way to assign a note
- **THEN** there is none, and the database refuses it if asked

#### Scenario: Pinned and ordered
- **WHEN** a person pins a note and drags it among their cards
- **THEN** it stays where they put it, as a todo does

### Requirement: Changing the kind of a card
A person who manages a card SHALL be able to change its kind. Changing a note to a todo SHALL make it an open todo, and its date SHALL become its due date. Changing a todo to a note SHALL first warn that its status and assignees will be dropped, and SHALL do so only when confirmed; its due date SHALL become the note's date. A repeating card SHALL keep its rule and its kept occurrences, which change kind with it. The change SHALL be recorded in the card's activity.

#### Scenario: Note to todo
- **WHEN** a person changes the note "call the bank" to a todo
- **THEN** it is an open todo with a checkbox

#### Scenario: Todo to note, warned
- **WHEN** a person changes a todo with a due date to a note
- **THEN** they are warned and, once they confirm, it is a note with that date as its date and no status

#### Scenario: Declined
- **WHEN** a person is warned and cancels
- **THEN** the card is unchanged

#### Scenario: A repeating todo becomes a note
- **WHEN** a person changes a repeating todo with a done occurrence and a written occurrence to a note, and confirms
- **THEN** it is a repeating note, the written occurrence is kept as a note, and the done mark is dropped

### Requirement: Notes on the board, in order and in sorting
A note SHALL appear on the board among the other cards, without a checkbox, and SHALL never be moved to or hidden as done. When cards are sorted by date, a dated note SHALL be placed by its date among dated todos, and cards with no date SHALL come after every dated card, in the order they would otherwise have. When every todo on a board is done and there are notes, the board SHALL still say that all the todos are done.

#### Scenario: Sorted by due date
- **WHEN** a board has a todo due tomorrow, a note dated today, a todo with no date and an undated note, sorted by date
- **THEN** the note dated today comes first, then the todo due tomorrow, and the undated note after them

#### Scenario: Only notes left
- **WHEN** every todo on a board is done and two notes remain
- **THEN** the notes are shown and so is the message that all todos are done
