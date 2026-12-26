# Spec Delta

## MODIFIED Requirements

### Requirement: The open board is named
The open board name SHALL always appear in the header. On phones it SHALL sit beside the logo and new-note pad, wrap to a second line when long, and truncate; it SHALL not be repeated at the bottom. On desktop its title SHALL allow up to 20rem before truncating. Pressing the name SHALL reveal boards, and the name SHALL end with a chevron that says so; with only the default board, the add-board tile SHALL be available. For a board the person can manage, a settings button beside the name SHALL open the board's panel on a wide screen; on a phone the panel SHALL be a row of the header's "more" menu.

#### Scenario: The name
- **WHEN** Lena is on "Work" and has more than one board
- **THEN** "Work" is shown in the header

#### Scenario: Only one board
- **WHEN** Lena has only the default board
- **THEN** "Focus" is shown in the header, and pressing it shows that board and a tile for adding another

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

#### Scenario: Board settings
- **WHEN** Lena, on a wide screen, presses the settings button beside the name of "Work"
- **THEN** the panel for "Work" opens, with its info and sharing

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

### Requirement: Switch boards from the name in the header
When a person has more than one board, each board SHALL be shown with its name, as a small cork board with a few of its open notes pinned on it, in the order the board shows them and without subtasks, on every screen size. They SHALL be out of sight until the open board's name is pressed, and pressing it again SHALL put them away; pointing at the name SHALL NOT bring them out. On a wide screen they SHALL come down under the name. On a phone they SHALL come out as a large card in the middle of the screen over a shadow that dims the page. On every screen they SHALL stay until a board is chosen, the name is pressed again, a press lands outside them or Escape is pressed, and a press outside them SHALL only put them away, without acting on what is behind them. The open board SHALL stand out. Choosing a board SHALL open it.

#### Scenario: Boards
- **WHEN** Lena has the boards "Focus", "Home" and "Work", is on "Home" and presses the name in the header
- **THEN** three small cork boards come down under the name, with the names under them, and the one for "Home" stands out

#### Scenario: Boards away
- **WHEN** the boards are out and Lena presses outside them, on a note
- **THEN** they go out of sight again, and the note does not open

#### Scenario: Pointing at the name
- **WHEN** Lena, on a wide screen, points at the name without pressing it
- **THEN** the name is lit and says that pressing it shows her boards, and the boards stay out of sight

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

### Requirement: Flags can be reached without a pointer
The boards SHALL come out when the name in the header is pressed with Enter or Space, or when one of them has the keyboard focus, and Escape SHALL put them away. The number keys 1 to 9 SHALL open the first nine boards, except while typing in a field.

#### Scenario: Keyboard
- **WHEN** Lena tabs to the name and presses Enter
- **THEN** the boards are out, with the names on them, and Escape puts them away

#### Scenario: Number keys
- **WHEN** Lena presses 2 while not typing
- **THEN** her second board opens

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
On a phone the header row SHALL hold only the new-note pad, the board name, the search button, a "more" button and the account button. Board settings (for a board the person can manage), Select, Sort and Notifications SHALL be rows of the "more" menu, each a glyph with a label, and the menu SHALL be a sheet at the bottom of the screen. On a wide screen every tool SHALL stay in the header row.

#### Scenario: The row on a phone
- **WHEN** Sam opens a board on a 375px phone
- **THEN** the header row shows the new-note pad, the board name, search, "more" and his avatar, and no select, sort or notifications button

#### Scenario: The menu on a phone
- **WHEN** Sam presses "more" on his personal board
- **THEN** a sheet rises from the bottom with Board settings, Select notes, Sort with the board's current sort, and Notifications with his unread count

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

### Requirement: Sort choices are named on a phone
On a phone the sort choices SHALL be a list in which each choice shows its drawing and its name, with the current choice marked. On a wide screen they SHALL stay a row of drawings, each named by its tooltip.

#### Scenario: Sorting on a phone
- **WHEN** Sam, on a phone, opens Sort from the "more" menu
- **THEN** he sees Newest first, Oldest first, Due date, Title and My order, each with its drawing, and Newest first is marked

#### Scenario: Sorting on a wide screen
- **WHEN** Lena presses the sort button on a desktop
- **THEN** the choices are a row of drawings under the button, each named when pointed at
