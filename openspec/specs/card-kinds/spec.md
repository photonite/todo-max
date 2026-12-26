# card-kinds Specification

## Purpose

A card on a board has a kind. A todo is something to finish, with a status, an optional due date and people it can be assigned to. A note is something to keep: it has none of those, and has the rest of what a card has. The kinds are listed with what each can do, so that another kind can be added later without changing how everything else works.

## Requirements

### Requirement: Every card has a kind
Every card SHALL be of exactly one kind, a todo or a note. Every card that existed before kinds were introduced SHALL be a todo. A new card SHALL be a todo unless it is created as a note. What a kind can do SHALL be decided in one list of kinds and their abilities, so that adding a kind adds one entry to it.

#### Scenario: Existing cards
- **WHEN** a person who had cards before notes existed opens their board
- **THEN** every card is a todo and looks and behaves as it did

### Requirement: A note has no status and no due date
A note SHALL have no status and no due date. It SHALL show no checkbox and no completion control, SHALL never be done, open, in progress or overdue, and SHALL NOT be offered a due date when it is written or edited. It SHALL NOT be assigned to anyone. A note's text, title, description, color, paper, frame and size, its pin, its place on a board and its order SHALL work as a todo's do.

#### Scenario: No checkbox
- **WHEN** a note is on the board
- **THEN** it shows no checkbox, no due date and no status

#### Scenario: Not assignable
- **WHEN** a person looks for a way to assign a note
- **THEN** there is none, and the database refuses it if asked

#### Scenario: Pinned and ordered
- **WHEN** a person pins a note and drags it among their cards
- **THEN** it stays where they put it, as a todo does

### Requirement: Notes are shared, discussed and edited like todos
A note SHALL be shareable by invitation or link, SHALL have comments, attachments and activity, and SHALL be editable in place by anyone on it, under the same rules as a todo. Comments and edits on a note SHALL notify the people on it as they do for a todo. A note SHALL NOT cause due or completion emails.

#### Scenario: Comment on a note
- **WHEN** Sam comments on a note shared with Lena
- **THEN** Lena is notified of the comment

#### Scenario: No due emails
- **WHEN** a day passes with a note on a board
- **THEN** no due or overdue email is sent for it

### Requirement: Any card can hold any kind
A card of any kind SHALL be able to hold cards of any kind: a todo can hold notes, and a note can hold sub-tasks (todos) and subnotes (notes). The nesting limit of 10 levels SHALL count cards of every kind. A card held by another SHALL have the color and paper of the card at the top, as sub-tasks do.

#### Scenario: A note under a todo
- **WHEN** Lena adds a note "hotel ideas" to the todo "trip to Rome"
- **THEN** "hotel ideas" appears inside "trip to Rome" with no checkbox

#### Scenario: A sub-task under a note
- **WHEN** Lena adds a todo "book flights" to the note "trip plan"
- **THEN** "book flights" appears inside "trip plan" with its checkbox, and can be completed

#### Scenario: Depth
- **WHEN** a person adds a card below the tenth level
- **THEN** it is not added and they are told how deep cards can go

### Requirement: Progress counts only todos
The count of done out of total shown for a card with sub-items SHALL count only its direct sub-tasks that are todos. A card that holds only notes SHALL show no count. Completing the sub-tasks of a note SHALL NOT change the note.

#### Scenario: Mixed
- **WHEN** a todo holds three sub-tasks, one done, and two notes
- **THEN** it shows 1/3

#### Scenario: Only notes
- **WHEN** a todo holds only notes
- **THEN** it shows no count

### Requirement: Creating a todo or a note
The control for creating a card on the board, and the row for adding a card inside another, SHALL offer a todo and a note. Choosing one SHALL open a draft card of that kind: a note's draft has a title and a description and no due date. The draft on the board SHALL offer three ways to stick it: to stay on the board, to write another, and to open the new card. Its controls, cancel included, SHALL be drawn icons, each reachable by keyboard and named for screen readers and by tooltip.

#### Scenario: New note from the board
- **WHEN** a person chooses to add a note and commits a title
- **THEN** a note with that title is on the board, with no checkbox, and the board stays open

#### Scenario: New sub-item
- **WHEN** a person adds a card inside another and chooses note
- **THEN** a subnote is added to it

#### Scenario: Three ways to stick
- **WHEN** a person has a draft open on the board
- **THEN** its bottom row offers cancel, open once stuck, write another once stuck, and stick, as icons with tooltips and no visible text, and the draft no longer says what can be done once it is stuck

#### Scenario: Sharing and attaching on a new note
- **WHEN** a person has stuck a note with the open control
- **THEN** the note's screen is open and they can share it, attach files and add comments on it straight away

#### Scenario: Sharing and attaching afterwards
- **WHEN** a person has stuck a note to stay on the board and then opens it
- **THEN** they can share it, attach files and add comments on it as on any card

### Requirement: Changing the kind of a card
A person who manages a card SHALL be able to change its kind. Changing a note to a todo SHALL make it an open todo. Changing a todo to a note SHALL first warn that its status, due date and assignees will be dropped, and SHALL do so only when confirmed. The change SHALL be recorded in the card's activity.

#### Scenario: Note to todo
- **WHEN** a person changes the note "call the bank" to a todo
- **THEN** it is an open todo with a checkbox

#### Scenario: Todo to note, warned
- **WHEN** a person changes a todo with a due date to a note
- **THEN** they are warned and, once they confirm, it is a note without its due date

#### Scenario: Declined
- **WHEN** a person is warned and cancels
- **THEN** the card is unchanged

### Requirement: Notes on the board, in order and in sorting
A note SHALL appear on the board among the other cards, without a checkbox, and SHALL never be moved to or hidden as done. When cards are sorted by due date, notes SHALL come after cards with a due date, in the order they would otherwise have. When every todo on a board is done and there are notes, the board SHALL still say that all the todos are done.

#### Scenario: Sorted by due date
- **WHEN** a board has a todo due tomorrow, a todo with no date and a note, sorted by due date
- **THEN** the todo due tomorrow comes first and the note after it

#### Scenario: Only notes left
- **WHEN** every todo on a board is done and two notes remain
- **THEN** the notes are shown and so is the message that all todos are done
