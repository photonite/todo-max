# Spec Delta

## Purpose
A person's own boards: creating, naming, switching and deleting them, putting todos on them, and what is kept for each board, so work and other things can be kept apart without changing who a todo is shared with.

## ADDED Requirements

### Requirement: Everyone has a default board
Every person SHALL have a default board named "Focus". It SHALL be the board a person starts on, SHALL be renamable, and SHALL NOT be deletable. A todo that has not been placed on another board SHALL be on the default board.

#### Scenario: A person with existing todos
- **WHEN** a person opens the app after boards are introduced
- **THEN** all their todos are on the default board, in the order and sort they had

### Requirement: Manage boards
A person SHALL be able to add a board, rename it, give it a paper color, change the order of their boards and delete a board other than the default. The default board SHALL always be first. A new board SHALL get a color the person's other boards do not already have while one is left. A name SHALL NOT be empty, SHALL be at most 40 characters, and SHALL be unique among that person's boards without regard to case. A person SHALL have at most 12 boards.

#### Scenario: Add a board
- **WHEN** Lena adds a board named "Home"
- **THEN** "Home" appears among her boards and she is taken to it

#### Scenario: The first extra board
- **WHEN** Lena has only the default board and opens her account menu
- **THEN** she can add a board from there

#### Scenario: A repeated name
- **WHEN** Lena adds a board named "home" while she has one named "Home"
- **THEN** it is not added and she is told the name is taken

### Requirement: Switch boards from the name in the header
When a person has more than one board, each board SHALL be shown with its name, as a small cork board with a few of its open notes pinned on it, in the order the board shows them and without subtasks, on a wide screen, and as a flag of its color along the bottom on a phone. They SHALL be out of sight until the open board's name is hovered, focused or touched, and SHALL go away shortly after the pointer leaves or when a board is chosen. The open board SHALL stand out. Choosing a board SHALL open it.

#### Scenario: Boards
- **WHEN** Lena has the boards "Focus", "Home" and "Work", is on "Home" and hovers the name in the header
- **THEN** three small cork boards come down under the name, with the names under them, and the one for "Home" stands out

#### Scenario: Boards away
- **WHEN** the pointer moves away from the boards
- **THEN** they go out of sight again

#### Scenario: Many boards
- **WHEN** Lena has twelve boards, some with long names
- **THEN** every name is shown whole and the list scrolls

#### Scenario: Only one board
- **WHEN** Lena has only the default board
- **THEN** nothing is shown

### Requirement: The open board is named
When a person has more than one board, the name of the open board SHALL be shown in the header, and on a phone on a small tab at the bottom of the screen. Hovering or touching it SHALL bring out the boards.

#### Scenario: The name
- **WHEN** Lena is on "Work" and has more than one board
- **THEN** "Work" is shown in the header

### Requirement: Flags can be reached without a pointer
The boards SHALL come out when the name in the header or one of them has the keyboard focus. The number keys 1 to 9 SHALL open the first nine boards, except while typing in a field.

#### Scenario: Keyboard
- **WHEN** Lena tabs to a flag
- **THEN** the boards are out, with the names on them

#### Scenario: Number keys
- **WHEN** Lena presses 2 while not typing
- **THEN** her second board opens

### Requirement: Each board has an address
Each board SHALL have its own address, `/b/<id>`, and the default board SHALL be at the main address. Opening a board's address SHALL show that board, and the browser's back and forward buttons SHALL move between the boards visited. When an address names a board the person does not have, they SHALL be taken to the default board.

#### Scenario: Open a board by its address
- **WHEN** Lena opens the address of her "Home" board
- **THEN** she sees the todos on "Home"

#### Scenario: Back between boards
- **WHEN** Lena goes from "Focus" to "Home" and presses the browser's back button
- **THEN** she is on "Focus" again

#### Scenario: An unknown board
- **WHEN** an address names a board that is not hers
- **THEN** she is taken to the default board

### Requirement: Put a todo on a board
A person SHALL be able to move a todo to another of their boards from the todo's menu. A todo SHALL be on one board for each person, so moving it SHALL NOT move it on anyone else's boards. A new todo SHALL be added to the board in view. A subtask SHALL be shown on its parent's board.

#### Scenario: Move by the menu
- **WHEN** Lena moves "Buy milk" to "Home"
- **THEN** it leaves her current board and appears on "Home"

#### Scenario: Shared todo on different boards
- **WHEN** Lena and Ana share a todo and Lena moves it to "Home"
- **THEN** it is still on Ana's board as it was

#### Scenario: A todo shared with someone
- **WHEN** Ana shares a todo with Lena
- **THEN** it arrives on Lena's default board

### Requirement: Order and sort belong to the board
Each board SHALL have its own sort and its own custom order, and both SHALL be remembered. Filters SHALL stay on when another board is opened, and SHALL apply to it as to the one before.

#### Scenario: Different sorts
- **WHEN** Lena sorts "Home" by title and leaves "Focus" sorted by newest
- **THEN** each board shows its own sort when she switches between them

### Requirement: Deleting a board keeps its todos
Deleting a board SHALL move its todos to the default board and SHALL NOT delete any todo. The person SHALL be asked to confirm.

#### Scenario: Delete a board
- **WHEN** Lena deletes "Home" and confirms
- **THEN** its todos appear on her default board and "Home" is gone

### Requirement: Boards are private
A person's boards, their names and which board a todo is on SHALL be visible only to that person, and SHALL NOT change what anyone else sees or who a todo is shared with.

#### Scenario: Someone else's boards
- **WHEN** Ana looks at a todo she shares with Lena
- **THEN** nothing shows which board Lena has put it on

### Requirement: Links open the todo on the right board
A link to a todo, in an email or a notification, SHALL open the todo and, when the person goes back, return to the board it is on for them.

#### Scenario: Back from a linked todo
- **WHEN** Lena opens a todo from a notification and goes back
- **THEN** she returns to the page of the board that todo is on for her
