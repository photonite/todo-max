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

## ADDED Requirements

### Requirement: A long press selects on a touch screen
On a touch screen, holding a note still for a moment while not in select mode SHALL start select mode with that note selected, without opening the note or acting on its buttons. The note SHALL show that it was picked up. Holding a note and moving it SHALL drag it as before and SHALL NOT start select mode. A short tap SHALL still open the note.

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
