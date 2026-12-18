# Board Filters Specification

## MODIFIED Requirements

### Requirement: Where filters live
The filters SHALL be inside the search panel opened by one header button, which SHALL carry a mark while any filter is on. Each filter SHALL open its choices in place, show what is chosen in its icon, and close when focus leaves it. They SHALL last for the browser tab and SHALL NOT affect anyone else. The search page SHALL offer its own filters without changing the board's.

#### Scenario: Back from a todo
- **WHEN** a user filters to doing, opens a note and goes back
- **THEN** the board is still filtered to doing

#### Scenario: On a phone
- **WHEN** a filter is on at 375 pixels wide
- **THEN** the header shows one search and filter button marked as active, and the page does not scroll horizontally

#### Scenario: Search filters are separate
- **WHEN** a person filters the search page to done and goes back to a board
- **THEN** the board keeps the filters it had before
