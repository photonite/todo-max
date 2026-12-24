# Spec Delta

## MODIFIED Requirements

### Requirement: Where filters live
The filters SHALL sit in the header beside the search field while the search is open, and the search button SHALL carry a mark while any filter is on. On a wide screen each filter SHALL be its own button and popup; on a phone, one filters button. They SHALL last for the browser tab and SHALL NOT affect anyone else. Searching every board SHALL use the same filters, so a choice carries between this board and every board.

#### Scenario: Back from a todo
- **WHEN** a user filters to doing, opens a note and goes back
- **THEN** the board is still filtered to doing

#### Scenario: Beside the field
- **WHEN** a user opens the search on a wide screen
- **THEN** the status, owner and for filters are in the header to the right of the search field

#### Scenario: One filter's choices
- **WHEN** a user on a wide screen presses the status filter button
- **THEN** a popup opens with only the status choices, and choosing one narrows the board at once

#### Scenario: On a phone
- **WHEN** a filter is on at 375 pixels wide
- **THEN** the closed header shows the search button marked as active, the open search shows one filters button marked as active, and the page does not scroll horizontally

#### Scenario: Closed with a filter on
- **WHEN** a user turns on the doing filter and closes the search
- **THEN** the board stays filtered to doing and the search button carries the mark

#### Scenario: Search filters are separate
- **WHEN** a person filters a board to to-do, switches the search to every board, and back
- **THEN** they are not separate any more: every board's matches are filtered to to-do, and back on the board it still is

### Requirement: Combining and clearing
Selections within one filter SHALL widen it and different filters SHALL narrow each other, and the board search text SHALL narrow them all. While any filter is on, the system SHALL show one control that clears the filters, leaving the search text as it is, and SHALL say so when nothing matches.

#### Scenario: Two filters
- **WHEN** a user selects doing and Sam as owner
- **THEN** only Sam's todos that are in progress are shown

#### Scenario: Two people
- **WHEN** a user selects Sam and Mia as owners
- **THEN** todos owned by either are shown

#### Scenario: Filters and text
- **WHEN** a user selects Sam as owner and types "tent"
- **THEN** only Sam's notes that match "tent" are shown

#### Scenario: Clearing keeps the text
- **WHEN** a user searching for "tent" with the doing filter on clears the filters
- **THEN** every note matching "tent" is shown, and the field still holds "tent"

#### Scenario: Nothing matches
- **WHEN** no note matches the filters
- **THEN** the board says nothing matches and offers to clear the filters
