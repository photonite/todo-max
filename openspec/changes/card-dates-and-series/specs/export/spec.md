# Spec Delta

## MODIFIED Requirements

### Requirement: Choosing what goes in
Before exporting, the person SHALL choose a format and which details to include: comments, activity, people, attachments, their own arrangement, and, for a card, its sub-cards, and, for a board, the cards on it from shared boards. A choice left on SHALL include its details and a choice turned off SHALL leave them out. Title, kind, description, status, due date, time and its zone, repeat rule, kept occurrences and nesting SHALL always be in.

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

#### Scenario: Sub-cards off on a series
- **WHEN** the person exports a series with sub-cards turned off
- **THEN** the file still holds its rule and which occurrences were done or skipped, without the content written in them

### Requirement: The JSON file
The JSON export SHALL be one file that holds every detail the person chose, with each card's kind, status, due date, time and zone, repeat rule, kept occurrences, nesting and order as the app has them, and a version number for its shape. A detail turned off SHALL be left out of the file, not written empty.

#### Scenario: A todo and a note
- **WHEN** a board with a todo and an undated note is exported as JSON
- **THEN** the todo carries its status and due date, and the note carries neither

#### Scenario: A series
- **WHEN** a repeating todo with one done and one skipped occurrence is exported as JSON
- **THEN** the card carries its date, its rule and both occurrences with their dates and states

#### Scenario: Version
- **WHEN** a JSON export is opened
- **THEN** it states the version of its shape

#### Scenario: Left out, not empty
- **WHEN** activity is turned off
- **THEN** the file has no activity entries at all

### Requirement: The Markdown file
The Markdown export SHALL be one file a person can read as plain text: each card as an item with its title, a todo with a mark for done or open and a note without one, its date, time and repeat rule in words when it has them, its description beneath it, and the cards inside it nested under it. Comments, activity, people and attachments chosen SHALL be written under their card. Arrangement SHALL NOT be offered, as text cannot hold it.

#### Scenario: Todos and notes
- **WHEN** a card with a done todo, an open todo and a note is exported as Markdown
- **THEN** the done todo is marked done, the open todo is marked open and the note has no mark

#### Scenario: A series
- **WHEN** a weekly series is exported as Markdown
- **THEN** its item reads its rule in words, and its kept occurrences are nested under it by date

#### Scenario: Nesting
- **WHEN** a card holds a sub-task that holds a subnote
- **THEN** the subnote reads as nested two levels under the card

#### Scenario: Arrangement not offered
- **WHEN** the person chooses Markdown
- **THEN** the choice for their own arrangement is not offered
