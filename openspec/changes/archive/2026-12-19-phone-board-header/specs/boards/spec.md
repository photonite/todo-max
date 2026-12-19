## MODIFIED Requirements

### Requirement: Switch boards from the name in the header
When a person has more than one board, each board SHALL be shown with its name, as a small cork board with a few of its open notes pinned on it, in the order the board shows them and without subtasks, on every screen size. On a wide screen they SHALL be out of sight until the open board's name is hovered, focused or touched, and SHALL go away shortly after the pointer leaves or when a board is chosen. On a phone they SHALL come out as a large card in the middle of the screen over a shadow that dims the page, when the name is touched, and stay until a board is chosen, the person touches outside them or presses Escape. The open board SHALL stand out. Choosing a board SHALL open it.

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

#### Scenario: Previews on a phone
- **WHEN** Sam, on a phone, touches the board's name in the header
- **THEN** a large card opens in the middle of the screen, over a shadow that dims the page, with each board as a small cork board with its notes pinned on, two to a row, and the open one stands out

#### Scenario: Staying open on a phone
- **WHEN** Sam has the boards open on a phone and waits
- **THEN** they stay out until he chooses a board, touches outside them or presses Escape

### Requirement: The open board is named
The name of the open board SHALL always be shown in the header, with one board too. On a phone it SHALL be in the first row of the header, beside the button that is the logo and the new-note pad, and run onto a second line below when it is long, cut with an ellipsis after that, and nothing SHALL be shown at the bottom of the screen for it. Hovering, focusing or touching it SHALL bring out the boards. With only the default board, they SHALL be that board and a tile for adding another board.

#### Scenario: The name
- **WHEN** Lena is on "Work" and has more than one board
- **THEN** "Work" is shown in the header

#### Scenario: Only one board
- **WHEN** Lena has only the default board
- **THEN** "Focus" is shown in the header, and hovering or touching it shows that board and a tile for adding another

#### Scenario: Adding the second board
- **WHEN** Lena, with only the default board, opens the boards from the name and presses the tile for adding a board
- **THEN** she can name the board and is taken to it

#### Scenario: The name on a phone
- **WHEN** Sam opens "Weekend trip away with the whole family" on a 375px phone
- **THEN** the header shows the logo button, the name with its first line level with the tools and a second line below it, cut with an ellipsis, and the tools, and the bottom of the screen has no tab for it and nothing over the footer

#### Scenario: Sort and pin choices on a phone
- **WHEN** Sam, on a phone, opens the search panel
- **THEN** the sort choices and the pin choices are in it, and the header has no sort button

## ADDED Requirements

### Requirement: Board names can have emoji
A board's name SHALL be allowed to include emoji, drawn as they are on notes, and the form for naming or renaming a board SHALL have the emoji picker. The limit of 40 characters SHALL count each character as the database does, so an emoji is not counted as two.

#### Scenario: Naming with an emoji
- **WHEN** Lena names a new board "Camping 🏕️" using the emoji picker
- **THEN** the board is created and its name is shown with the emoji drawn, in the header and in the panel

#### Scenario: Forty emoji
- **WHEN** Sam names a board with 40 emoji
- **THEN** it is accepted, and a forty-first is not
