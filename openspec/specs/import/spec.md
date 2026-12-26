# import Specification

## Purpose
Lets a person bring a JSON export file back into the app as new cards or a new board, so a backup can be restored and cards can move between accounts. Only the person's own content comes back.

## Requirements

### Requirement: Import an export file
A person SHALL be able to choose a JSON file made by the app's export and import it. A card file SHALL create that card with everything inside it, on the board the import was started from, or in Unsorted when it was started from the user menu. A board file SHALL create a new board holding its cards. A file of everything SHALL create each of its boards with their cards, and put the cards that were in Unsorted in Unsorted.

#### Scenario: A card file
- **WHEN** Sam imports a file exported from the todo "trip to Rome", which held a note "hotel ideas" and a sub-task "book flights"
- **THEN** Sam has a new "trip to Rome" in Unsorted with "hotel ideas" and "book flights" inside it

#### Scenario: A card file from a board
- **WHEN** Sam opens the management panel of his board "Work" and imports a card file there
- **THEN** the new card is on "Work", not in Unsorted

#### Scenario: A card file from the user menu
- **WHEN** Sam imports a card file from the user menu
- **THEN** the new card is in Unsorted

#### Scenario: A file of everything
- **WHEN** Sam imports, from the user menu, a file of everything with the boards "Home" and "Work" and two cards that were in Unsorted
- **THEN** Sam has new boards "Home" and "Work" with their cards, named with a number if the names are taken, and the two cards in Unsorted, and he is taken to his default board

#### Scenario: Too many boards in a file of everything
- **WHEN** the boards in the file and the boards Sam has would pass the most a person can have
- **THEN** he is told so at the preview and nothing is created

#### Scenario: A board file
- **WHEN** Sam imports a file exported from the board "Home" with three cards
- **THEN** Sam has a new board "Home" holding those three cards

#### Scenario: Imported twice
- **WHEN** Sam imports the same card file twice
- **THEN** Sam has two separate copies, and neither changes the other or any existing card

### Requirement: What comes back
An import SHALL restore, for every card in the file, its title, kind, description, due date, status, attachments and sub-cards at every level, and for each top-level card its color, paper, frame and size. Everything SHALL belong to the person importing.

#### Scenario: Status is kept
- **WHEN** Sam imports a file in which "book flights" was done
- **THEN** the new "book flights" is done and the others are as they were

#### Scenario: In progress is kept inside a card
- **WHEN** Sam imports a file in which the sub-todo "book flights" was in progress
- **THEN** the new "book flights" is in progress

#### Scenario: A top-level todo in progress comes in open
- **WHEN** Sam imports a file in which a top-level todo was in progress
- **THEN** the new todo is open, because only a todo on a shared board can be started and an imported one is no one else's

#### Scenario: Finished todo with finished parts
- **WHEN** Sam imports a done todo whose sub-tasks were all done
- **THEN** the todo and every sub-task are done

#### Scenario: Own cards
- **WHEN** Sam imports a file Lena exported
- **THEN** every card in it belongs to Sam, with no one else on it

### Requirement: What does not come back
An import SHALL NOT create comments, activity, people (members, assignees, invitations), pins or positions. It SHALL NOT send any email or notification.

#### Scenario: People and comments in the file
- **WHEN** Sam imports a file whose cards had comments, an assignee and an invitation
- **THEN** the new cards have none of them and no one is notified

#### Scenario: Cards from a shared board
- **WHEN** Sam imports a board file that Lena exported with cards from a shared board
- **THEN** those cards are Sam's own copies, with no sharing and no one else on them

#### Scenario: Activity starts fresh
- **WHEN** Sam imports a card file
- **THEN** each new card's activity shows only what the import did, as Sam, now, and none of the file's own

### Requirement: Preview before writing
Before anything is created, the person SHALL see how many cards, sub-cards and boards the file holds and which kinds of content will be left out, and SHALL confirm. Cancelling SHALL create nothing.

#### Scenario: Preview
- **WHEN** Sam chooses a file with 12 cards, 3 of them sub-cards, from a board
- **THEN** he sees "12 cards, 1 board" and that comments, activity and people will be left out, and nothing exists yet

#### Scenario: Cancel
- **WHEN** Sam cancels at the preview
- **THEN** nothing was created

### Requirement: A new board
A board file SHALL create a board with the file's name, color, sort and surface. A name already used by one of the person's boards, ignoring case, or by their default board, SHALL be made unique by adding a number. A person who already has the most boards allowed SHALL be refused before anything is created.

#### Scenario: Name taken
- **WHEN** Sam, who has a board "Home", imports a file of a board "Home"
- **THEN** the new board is named "Home (2)"

#### Scenario: Too many boards
- **WHEN** Sam has the most boards allowed and imports a board file
- **THEN** he is told he has too many boards and nothing is created

### Requirement: A bad file creates nothing
The whole file SHALL be checked before anything is created. A file that is not an app export, is of a newer version than the app understands, is over the size limit or holds more than 500 cards, nests deeper than a card can, or holds data the app would not accept from a person (a title, a link, a date, a color) SHALL create nothing and SHALL say what was wrong.

#### Scenario: Not an export
- **WHEN** Sam chooses a file that is not JSON, or JSON that is not an export
- **THEN** he is told it is not an export file and nothing is created

#### Scenario: Newer version
- **WHEN** Sam chooses a file whose version is newer than the app knows
- **THEN** he is told the file is from a newer version and nothing is created

#### Scenario: Too deep
- **WHEN** a file nests cards deeper than the app allows
- **THEN** nothing is created and he is told why

#### Scenario: Invalid value
- **WHEN** a file holds an attachment link that is not http or https
- **THEN** nothing is created and he is told which card it was

#### Scenario: Failure part-way
- **WHEN** something fails after some of an import's boards and cards were made
- **THEN** none of them is kept, and Sam is told the import did not happen

### Requirement: Signed in, own session
An import SHALL be done only by a signed-in person, with their own access, and a request from another site SHALL be refused.

#### Scenario: Signed out
- **WHEN** someone not signed in sends a file
- **THEN** it is refused and nothing is created

### Requirement: Where the control is
The control to import SHALL be in the user menu and in a "more actions" menu of a board's management panel, as a row in one colour with a label, drawn like the rest of the app's icons, in the person's language. The panel it opens SHALL be set out like the export panel: a heading, the file's counts, what is left out, and icons to cancel or confirm.

#### Scenario: In another language
- **WHEN** Sam uses the app in Spanish
- **THEN** the control, the preview and every message are in Spanish

### Requirement: All of an import or none of it
An import SHALL be made all at once or not at all. Something failing part-way, or the request being stopped before it ends, SHALL NOT leave any of its boards or cards behind, so importing the same file again makes one copy.

#### Scenario: Stopped before the end
- **WHEN** the request making an import is stopped part-way, by its time limit or because the server stops
- **THEN** none of the import is kept, and importing the file again makes one copy, not two

#### Scenario: A large file
- **WHEN** Sam imports a file of 500 cards
- **THEN** it is made whole, well within the time a request is given
