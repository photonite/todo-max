# export Specification

## Purpose
Lets a person take a card or a board out of the app as a file: a lossless copy to keep and a readable copy to use elsewhere. An export holds what the person can see, as much of it as they choose.

## Requirements

### Requirement: Export a card
A person SHALL be able to export any card they can open, of any kind, from that card's menu. The export SHALL hold the card and, unless the person turns it off, every card inside it at every level.

#### Scenario: A card with sub-cards
- **WHEN** Lena exports the todo "trip to Rome", which holds a note "hotel ideas" and a sub-task "book flights"
- **THEN** the file holds "trip to Rome" with "hotel ideas" and "book flights" inside it

#### Scenario: Without sub-cards
- **WHEN** Lena turns off sub-cards and exports "trip to Rome"
- **THEN** the file holds only "trip to Rome"

#### Scenario: A note
- **WHEN** Lena exports a note
- **THEN** the file holds it with no status and no due date

### Requirement: Export a board
A person SHALL be able to export any board in their panel of boards other than Unsorted, from that board's management panel, including a board shared with them. The export SHALL hold the board and every card on it, each with the cards inside it.

#### Scenario: One of their boards
- **WHEN** Sam exports his board "Home"
- **THEN** the file holds "Home" and every card on it, each with what is inside it

#### Scenario: A shared board
- **WHEN** Sam exports a board Lena shared with him
- **THEN** the file holds the cards Sam can see on it

#### Scenario: Without cards from shared boards
- **WHEN** Sam turns off cards from shared boards and exports a board where his card "book flights" is inside a card of Lena's
- **THEN** the file holds "book flights" where Lena's card would have been, and not Lena's card

#### Scenario: Unsorted
- **WHEN** Sam looks for a way to export Unsorted
- **THEN** there is none

### Requirement: Export everything
A person SHALL be able to export everything from the user menu: every board they can open, the default board and boards shared with them included, each with its cards, and the cards that are in Unsorted. The file SHALL have the same choices of format and content as a board's, and SHALL read back through import.

#### Scenario: Everything
- **WHEN** Sam exports everything as JSON
- **THEN** the file lists each of his boards with its cards, and the cards in Unsorted, and is named "everything" with the date

#### Scenario: In Markdown
- **WHEN** Sam exports everything as Markdown
- **THEN** each board is a heading with its cards under it, and Unsorted comes last, in Sam's language

### Requirement: What the person can see, and no more
An export SHALL hold what the person can see on the screen and nothing else, as the app shows it to them. No choice SHALL add anything the person cannot see.

#### Scenario: Another person's address
- **WHEN** the person is shown only Lena's name on a shared card and exports it
- **THEN** the file holds Lena's name and not her address

#### Scenario: A card the person cannot open
- **WHEN** a board holds a card the person cannot open and they export the board
- **THEN** that card is not in the file

#### Scenario: Access lost before the file is made
- **WHEN** the person loses access to a card after choosing to export it and before the file is made
- **THEN** no file is made and they are told they can no longer see it

### Requirement: People as the card shows them
With people on, an export SHALL hold everyone the card's screen lists: its owner, its members, those on it through the card above or a shared board (marked as such), those assigned, and pending invitations with whether each is assigned. A card opened from a shared board that keeps order or looks together SHALL be exported as that board shows it.

#### Scenario: Inherited people and invitations
- **WHEN** Sam exports "book flights", which Lena is on through the board and which has a pending invitation to ana@example.com that is assigned
- **THEN** the file lists Lena as on it through the board, and the invitation as pending and assigned

#### Scenario: A card from a shared board
- **WHEN** Sam exports a card from the screen he opened it on from a shared board that pins and frames cards together
- **THEN** the file's pin and frame are the board's, as that screen shows them

### Requirement: Choosing what goes in
Before exporting, the person SHALL choose a format and which details to include: comments, activity, people, attachments, their own arrangement, and, for a card, its sub-cards, and, for a board, the cards on it from shared boards. A choice left on SHALL include its details and a choice turned off SHALL leave them out. Title, kind, description, status, due date and nesting SHALL always be in.

#### Scenario: Comments off
- **WHEN** the person turns off comments and exports
- **THEN** the file has no comments

#### Scenario: Everything on
- **WHEN** the person leaves every choice on and exports
- **THEN** the file holds every detail they can see for those cards

#### Scenario: Shared-board cards off
- **WHEN** the person exports a board with cards from shared boards turned off
- **THEN** the file holds only the cards they own

#### Scenario: Choices come back
- **WHEN** the person exports again later
- **THEN** the panel opens with the choices they made last time

### Requirement: The JSON file
The JSON export SHALL be one file that holds every detail the person chose, with each card's kind, status, due date, nesting and order as the app has them, and a version number for its shape. A detail turned off SHALL be left out of the file, not written empty.

#### Scenario: A todo and a note
- **WHEN** a board with a todo and a note is exported as JSON
- **THEN** the todo carries its status and due date, and the note carries neither

#### Scenario: Version
- **WHEN** a JSON export is opened
- **THEN** it states the version of its shape

#### Scenario: Left out, not empty
- **WHEN** activity is turned off
- **THEN** the file has no activity entries at all

### Requirement: The Markdown file
The Markdown export SHALL be one file a person can read as plain text: each card as an item with its title, a todo with a mark for done or open and a note without one, its description beneath it, and the cards inside it nested under it. Comments, activity, people and attachments chosen SHALL be written under their card. Arrangement SHALL NOT be offered, as text cannot hold it.

#### Scenario: Todos and notes
- **WHEN** a card with a done todo, an open todo and a note is exported as Markdown
- **THEN** the done todo is marked done, the open todo is marked open and the note has no mark

#### Scenario: Nesting
- **WHEN** a card holds a sub-task that holds a subnote
- **THEN** the subnote reads as nested two levels under the card

#### Scenario: Arrangement not offered
- **WHEN** the person chooses Markdown
- **THEN** the choice for their own arrangement is not offered

### Requirement: The file and its name
An export SHALL be saved to the person's device as a file named after the card or board, safe to save under on any device, with its date. A name that is empty or has nothing safe in it SHALL fall back to a name in the person's language for a card or a board.

#### Scenario: A named card
- **WHEN** Lena exports the card "trip / Rome: ideas"
- **THEN** the file is named for it with no characters a device refuses

#### Scenario: Nothing safe in the name
- **WHEN** a card's title is only characters a device refuses
- **THEN** the file is named "card" with its date, in the person's language

### Requirement: Language and direction
Everything the app writes into an export, the labels in Markdown and the name of the file, SHALL be in the person's language, and dates SHALL be in a form that is the same in every language. Text people wrote SHALL be exported as written, and in Markdown a right-to-left card SHALL keep its direction.

#### Scenario: Spanish
- **WHEN** a person using Spanish exports a card as Markdown
- **THEN** the labels the app adds are in Spanish and the card's own text is as written

#### Scenario: Arabic text
- **WHEN** a card written in Arabic is exported as Markdown
- **THEN** its text is as written and reads right to left

### Requirement: Exporting is safe and tells the truth
Exporting SHALL NOT change anything in the app. While the file is being made the control SHALL show it is working, and a failure SHALL say so and let the person try again, without leaving a partial file. A board too large to export SHALL be refused with a clear message, not cut short.

#### Scenario: Nothing changes
- **WHEN** a person exports a card
- **THEN** no card, board, activity entry or notification is created or changed

#### Scenario: Failure
- **WHEN** the file cannot be made
- **THEN** the person is told and can try again, and no partial file is saved

#### Scenario: Too large
- **WHEN** a board is larger than an export can hold
- **THEN** the person is told it is too large and no file is made

### Requirement: Where the controls are
The export control SHALL be on a card's toolbar, in a "more actions" menu of a board's management panel (set apart from the tools that edit by a vertical separator) and, for everything, in the user menu as a row in one colour with a label, and SHALL be an icon with a label for those who cannot see it, drawn like the rest of the app's icons. It SHALL work by touch and by keyboard, and its panel SHALL read right to left in a right-to-left language.

#### Scenario: On a card
- **WHEN** a person opens a card
- **THEN** its toolbar offers export, after a vertical separator that sets it apart from the tools that edit the card

#### Scenario: On a board
- **WHEN** a person opens a board's management panel
- **THEN** it offers export in its more-actions menu, apart from the editing tools by a vertical separator, and the board's header does not

#### Scenario: By keyboard
- **WHEN** a person uses only the keyboard
- **THEN** they can open the panel, choose and export
