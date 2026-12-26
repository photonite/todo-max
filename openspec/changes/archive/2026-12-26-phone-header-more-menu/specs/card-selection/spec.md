# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
