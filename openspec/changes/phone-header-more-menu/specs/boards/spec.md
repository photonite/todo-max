# Spec Delta

## MODIFIED Requirements

### Requirement: The open board is named
The open board name SHALL always appear in the header. On phones it SHALL sit beside the logo and new-note pad, wrap to a second line when long, and truncate; it SHALL not be repeated at the bottom. On desktop its title SHALL allow up to 20rem before truncating. Hovering, focusing or touching the name SHALL reveal boards; with only the default board, the add-board tile SHALL be available.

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
- **WHEN** Sam, on a phone, opens the "more" menu in the header and chooses Sort
- **THEN** the sort choices are shown in place of the menu, and the header has no sort button of its own

#### Scenario: Wider board title on desktop
- **WHEN** Lena opens a long board name on a desktop
- **THEN** the header title can use up to 20rem before truncating

### Requirement: People on a shared board
The system SHALL show the people on a shared board above its cards, each as a tag with their photo. The owner SHALL come first and be marked as the owner, admins SHALL be marked as admins, and the viewer's own tag SHALL be shown and told apart from the others. An add-people tag SHALL open the sharing tab. On a phone the tags SHALL NOT be shown above the cards; instead the header's "more" menu SHALL have a People row, and the board name SHALL carry a shared mark.

#### Scenario: Told apart
- **WHEN** Ana, an admin, opens a shared board owned by Lena with Sam as a member
- **THEN** she sees Lena's tag first and marked as the owner, her own tag marked as an admin and told apart as hers, and Sam's tag

#### Scenario: Adding people
- **WHEN** a user presses the add-people tag
- **THEN** the sharing tab of the board's panel opens

#### Scenario: No tags on a phone
- **WHEN** Ana opens the shared board on a 375px phone
- **THEN** the first notes start right under the header with no people tags above them, and the board name carries a shared mark that is announced as shared

## ADDED Requirements

### Requirement: The board's people in the "more" menu
On a phone, the "more" menu of a shared board SHALL have a People row, first in the menu, showing the photos of up to three people, owner first, and the number of people on the board. Choosing it SHALL close the menu and open the sharing tab of the board's panel. A board that is not shared SHALL have no People row.

#### Scenario: People row
- **WHEN** Ana, on a phone, opens "more" on a shared board with six people
- **THEN** the first row shows Lena's photo and two more, and the number 6

#### Scenario: Opening the people
- **WHEN** Ana chooses the People row
- **THEN** the menu closes and the sharing tab of the board's panel opens, listing everyone on the board with the owner and admins marked

#### Scenario: Personal board
- **WHEN** Sam opens "more" on a board that is not shared
- **THEN** the menu has no People row

### Requirement: The phone header keeps room for the name
On a phone the header row SHALL hold only the new-note pad, the board name, the search button, a "more" button and the account button. Select, Sort and Notifications SHALL be rows of the "more" menu, each a glyph with a label, and the menu SHALL be a sheet at the bottom of the screen. On a wide screen every tool SHALL stay in the header row.

#### Scenario: The row on a phone
- **WHEN** Sam opens a board on a 375px phone
- **THEN** the header row shows the new-note pad, the board name, search, "more" and his avatar, and no select, sort or notifications button

#### Scenario: The menu on a phone
- **WHEN** Sam presses "more" on his personal board
- **THEN** a sheet rises from the bottom with Select notes, Sort with the board's current sort, and Notifications with his unread count

#### Scenario: Wide screen unchanged
- **WHEN** Lena opens a board on a desktop
- **THEN** search, select, sort, notifications and her account are all buttons in the header row, and there is no "more" button

### Requirement: The "more" menu shows unread notifications
On a phone the "more" button SHALL carry a mark while the person has unread notifications, and its accessible name SHALL include the unread count. The Notifications row SHALL show the count, and choosing it SHALL open the notification list. The search button SHALL keep its own filter mark.

#### Scenario: Unread mark
- **WHEN** Sam, on a phone, has two unread notifications
- **THEN** the "more" button carries a mark and is announced with the count, and the menu's Notifications row shows 2

#### Scenario: Opening the list from the menu
- **WHEN** Sam chooses Notifications in the "more" menu
- **THEN** the menu closes, the notification list opens and the unread count becomes zero

#### Scenario: No unread notifications
- **WHEN** Sam has no unread notifications
- **THEN** the "more" button carries no mark

### Requirement: The "more" menu closes like the other menus
The "more" menu SHALL close when a row's action starts, when the person touches outside it, presses Escape, or uses the phone's back button. While it is open the board name SHALL stay in view. When it closes, the keyboard focus SHALL return to the "more" button.

#### Scenario: Touch outside
- **WHEN** Sam opens "more" and touches the board behind it
- **THEN** the menu closes and nothing on the board is pressed

#### Scenario: Back button
- **WHEN** Sam opens "more" and presses the phone's back button
- **THEN** the menu closes and he stays on the board

#### Scenario: Keyboard
- **WHEN** a keyboard user opens "more", then presses Escape
- **THEN** the menu closes and the focus is back on the "more" button
