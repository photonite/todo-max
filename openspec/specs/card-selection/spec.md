# card-selection Specification

## Purpose

Lets a person select several cards on a board and move, add, take off or delete them together, straight from the board view, without opening each card.

## Requirements

### Requirement: Select mode is entered from the board
A board, Unsorted included, SHALL have a select toggle in its header, shown as a glyph with a label and a tooltip; on a phone the toggle SHALL be the Select notes row of the header's "more" menu. Turning it on SHALL start select mode with nothing selected. On a device with a keyboard, Shift-click or Cmd/Ctrl-click on a note SHALL start select mode with that note selected. On a touch screen, holding a note still SHALL start select mode with that note selected.

#### Scenario: Toggle starts select mode
- **WHEN** a person presses the select toggle on a board
- **THEN** the board is in select mode, no card is selected and the action bar is shown

#### Scenario: Modifier-click starts select mode on desktop
- **WHEN** a person Shift-clicks or Cmd-clicks a note while not in select mode
- **THEN** the board enters select mode with that note selected, and the note does not open

#### Scenario: The toggle on a phone
- **WHEN** a person on a phone opens the header's "more" menu and chooses Select notes
- **THEN** the menu closes, the board is in select mode with no card selected, and the action bar is shown

### Requirement: A tap selects in select mode
In select mode, pressing a note SHALL select or unselect it and SHALL NOT open it, and its pin, done checkbox and delete buttons SHALL NOT act. Notes SHALL NOT be dragged in select mode. A selected note SHALL look selected and SHALL be announced as selected to assistive technology. The selection SHALL be operable from the keyboard.

#### Scenario: Tap toggles a note
- **WHEN** a person presses an unselected note in select mode
- **THEN** the note is selected and does not open
- **AND WHEN** they press it again
- **THEN** it is no longer selected

#### Scenario: No drag in select mode
- **WHEN** a person in select mode holds and moves a note
- **THEN** the board order does not change

#### Scenario: Keyboard selection
- **WHEN** a keyboard user focuses a note in select mode and presses Space or Enter
- **THEN** the note's selection toggles and its selected state is announced

### Requirement: The action bar
In select mode the board SHALL show an action bar with the number of selected cards, a control to select every card the board currently shows under its filters, a control to clear the selection, and the actions Move, Add, Take off and Delete/Leave. Each control SHALL be a glyph with a label and a tooltip. The actions SHALL be disabled while nothing is selected.

#### Scenario: Count follows the selection
- **WHEN** a person selects three notes
- **THEN** the bar says three are selected and the actions are enabled

#### Scenario: Select all respects filters
- **WHEN** a board is filtered to show five of its twelve cards and the person presses select all
- **THEN** exactly those five cards are selected

#### Scenario: Nothing selected
- **WHEN** select mode is on with no card selected
- **THEN** Move, Add, Take off and Delete/Leave are disabled

### Requirement: Move selected cards to a board
Move SHALL let the person choose one of their personal boards, the default board included, a shared board they are a member of, or a new board, and SHALL take each selected card off the board in view and put it on the chosen one. A card's places on other boards SHALL stay as they were. On Unsorted, Move SHALL NOT be offered.

#### Scenario: Move from one board to another
- **WHEN** a person on board Work selects two cards and moves them to Home
- **THEN** both cards are on Home and no longer on Work, and any other boards they were on keep them

#### Scenario: Move to a new board
- **WHEN** a person chooses a new board named Errands as the target of Move
- **THEN** the board Errands is made and the selected cards are moved onto it

### Requirement: Add selected cards to a board
Add SHALL let the person choose a board as Move does and SHALL put each selected card on it while keeping it on the board in view. A card that is already on the chosen board SHALL be left as it is and counted as already there, not as skipped. On Unsorted, Add SHALL put the cards on the chosen board, which takes them out of Unsorted.

#### Scenario: Add keeps the card here
- **WHEN** a person on Work adds two selected cards to Home
- **THEN** both cards are on Work and on Home

#### Scenario: Add from Unsorted
- **WHEN** a person on Unsorted adds three selected cards to Focus
- **THEN** the three cards are on Focus and no longer in Unsorted

### Requirement: Take selected cards off the board
Take off SHALL take each selected card off the board in view and leave its other places as they were. A card taken off its last board SHALL be in Unsorted. On Unsorted, Take off SHALL NOT be offered.

#### Scenario: Take off the only board
- **WHEN** a person takes a selected card off Work, and Work was its only board
- **THEN** the bar asks first, saying a card on no other board goes to Unsorted
- **AND** once confirmed, the card is in Unsorted

### Requirement: Delete or leave selected cards
Delete/Leave SHALL delete each selected card the person owns and SHALL leave each selected card they do not own, following the rules for deleting and leaving a single card from the board. Deleted cards SHALL leave the board at once, and the deletions SHALL be carried out only when the undo window ends or the person leaves the page.

#### Scenario: Mixed ownership
- **WHEN** a person deletes a selection of three cards they own and two cards shared with them
- **THEN** the three are deleted and the person leaves the two

### Requirement: One confirmation, with warnings
The bar SHALL use one in-place confirmation, not a modal dialog. Delete/Leave SHALL always ask in it, stating how many cards will be deleted and how many left. Take off SHALL always ask in it. Move and Add SHALL ask only when some selected cards cannot be acted on. The confirmation SHALL then warn how many will be skipped and why, and its button SHALL state how many will be acted on. When no selected card can be acted on, it SHALL show only the warning and no action button.

#### Scenario: Clean move acts at once
- **WHEN** every selected card can be moved and the person chooses a target board
- **THEN** the cards are moved without a confirmation

#### Scenario: Partial take off warns first
- **WHEN** on a shared board a member who is not an admin selects five cards, two of them owned by others, and presses Take off
- **THEN** the confirmation says two cannot be removed because they are not the person's, and its button offers to take off three
- **AND WHEN** they confirm
- **THEN** the three are taken off and the two stay on the board

#### Scenario: Nothing allowed
- **WHEN** none of the selected cards can be taken off and the person presses Take off
- **THEN** the confirmation shows the warning with no button that acts

#### Scenario: Delete always confirms
- **WHEN** a person presses Delete/Leave with cards selected
- **THEN** the confirmation states the number to delete and the number to leave before anything happens

### Requirement: Permissions are checked for each card
Each card SHALL be acted on only when the person may do so alone: anyone with access SHALL place a card on their personal boards, any member SHALL add a card to a shared board, and a card SHALL be taken off a shared board only by its owner or by the board's owner or an admin. The server SHALL check each card and SHALL report the cards it acted on and those it skipped, so a request made outside the UI cannot act on a card the person may not act on.

#### Scenario: Server skips a disallowed card
- **WHEN** a request asks to take off a shared board a card the person neither owns nor administers
- **THEN** that card stays on the board and is reported as skipped, and the other cards in the request are acted on

### Requirement: Batch result and Undo
After an action, the system SHALL show a toast that says how many cards were acted on and how many skipped, with one Undo for the whole batch. Undo SHALL revert exactly the cards the action changed and SHALL leave alone cards that were skipped or already on the target. Leaving a card SHALL NOT be undone. Undo SHALL be offered for the same time as undo of a single deletion.

#### Scenario: Undo a move
- **WHEN** a person moves three cards from Work to Home and presses Undo
- **THEN** the three cards are back on Work and off Home

#### Scenario: Undo an add with a card already there
- **WHEN** a person adds two cards to Home, one of which was already on Home, and presses Undo
- **THEN** only the card the add put on Home is taken off it

#### Scenario: Undo a delete
- **WHEN** a person deletes three cards and presses Undo before the window ends
- **THEN** the three cards are back on the board and are not deleted

### Requirement: Leaving select mode
Select mode SHALL end, clearing the selection, when the person presses the toggle again, presses Escape when no confirmation is open, finishes an action, unselects the last selected card, or switches to another board. A selection SHALL NOT carry over to another board. Escape while the confirmation is open SHALL close the confirmation and keep the selection.

#### Scenario: Escape closes the confirmation first
- **WHEN** the confirmation is open and the person presses Escape
- **THEN** the confirmation closes and the cards stay selected
- **AND WHEN** they press Escape again
- **THEN** select mode ends

#### Scenario: Switching boards clears the selection
- **WHEN** a person with two cards selected switches to another board
- **THEN** that board is not in select mode and nothing is selected

#### Scenario: Unselecting the last card
- **WHEN** a person in select mode with one card selected presses that card again
- **THEN** select mode ends, the action bar goes away, and the keyboard focus stays on that card

### Requirement: Select mode in every language and on touch
The select toggle, the bar and the confirmation SHALL be translated into every supported language, SHALL read right to left in a right-to-left language, and SHALL be usable by touch on phones, with the bar staying on screen while the board scrolls.

#### Scenario: Phone use
- **WHEN** a person on a phone scrolls a long board in select mode
- **THEN** the action bar stays in view and every control can be tapped

### Requirement: A long press selects on a touch screen
On a touch screen, holding a note still for a moment while not in select mode SHALL start select mode with that note selected, without opening the note or acting on its buttons. The note SHALL show that it was picked up, with a dashed outline where a selected note's solid one goes, in both light and dark mode. Holding a note and moving it SHALL drag it as before and SHALL NOT start select mode. A short tap SHALL still open the note.

#### Scenario: Hold still to select
- **WHEN** Sam, on a phone, holds a note on his board without moving it
- **THEN** the board enters select mode with that note selected, the action bar is shown, and the note does not open

#### Scenario: Hold and move still drags
- **WHEN** Sam, on a phone, holds a note on a board sorted by custom order and moves it
- **THEN** the note is dragged to its new place and the board is not in select mode

#### Scenario: A tap still opens
- **WHEN** Sam taps a note briefly
- **THEN** the note opens and the board is not in select mode

#### Scenario: Holding a note's button
- **WHEN** Sam holds a note's done checkbox or pin without moving
- **THEN** the board enters select mode with that note selected, and the note's done state and pin do not change

### Requirement: Selected cards out of view stay selected
Searching or filtering while selecting SHALL NOT unselect cards it hides. While any selected card is hidden, the bar SHALL show a hidden mark with how many, named by its tooltip, and every action SHALL ask first and say how many of the cards it acts on are hidden. Select all SHALL add the cards in view and keep the hidden ones selected.

#### Scenario: Searching while selecting
- **WHEN** Lena has "Buy gas" and "Pack the bags" selected and searches for "tent", which hides "Buy gas"
- **THEN** the bar still says 2 selected and shows a hidden mark with 1, and pressing Delete asks first and says it includes 1 card the search or filters hide

#### Scenario: Clearing the search
- **WHEN** Lena then clears the search
- **THEN** "Buy gas" shows again, still selected, and the hidden mark goes away
