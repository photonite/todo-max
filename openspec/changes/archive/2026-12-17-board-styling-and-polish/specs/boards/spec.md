## MODIFIED Requirements

### Requirement: The open board is named
The name of the open board SHALL always be shown in the header, with one board too, and on a phone on a small tab at the bottom of the screen. Hovering, focusing or touching it SHALL bring out the boards. With only the default board, they SHALL be that board and a tile for adding another board.

#### Scenario: The name
- **WHEN** Lena is on "Work" and has more than one board
- **THEN** "Work" is shown in the header

#### Scenario: Only one board
- **WHEN** Lena has only the default board
- **THEN** "Focus" is shown in the header, and hovering or touching it shows that board and a tile for adding another

#### Scenario: Adding the second board
- **WHEN** Lena, with only the default board, opens the boards from the name and presses the tile for adding a board
- **THEN** she can name the board and is taken to it

### Requirement: Manage boards
A person SHALL be able to add a board, rename it, give it a paper color, change the order of their boards and delete a board other than the default, and SHALL add a board from the panel of boards and not from the account menu. The default board SHALL be first. A name SHALL be 1 to 40 characters and unique among the person's boards without regard to case, a new board SHALL get a color the person's other boards do not have while one is left, and a person SHALL have at most 12 boards.

#### Scenario: Add a board
- **WHEN** Lena adds a board named "Home"
- **THEN** "Home" appears among her boards and she is taken to it

#### Scenario: The first extra board
- **WHEN** Lena has only the default board and opens the boards from the name in the header
- **THEN** she can add a board from there, and the account menu has no entry for it

#### Scenario: A repeated name
- **WHEN** Lena adds a board named "home" while she has one named "Home"
- **THEN** it is not added and she is told the name is taken

## ADDED Requirements

### Requirement: A board has a surface
Each board SHALL have a surface, the backdrop behind its notes, chosen from dots, grid paper, ruled paper, linen, cork, wood, bamboo, felt, glass, styrofoam, baize, chalkboard and plain, drawn in files apart from the styles and fitting the color mode. A new board and every board that existed before SHALL have dots. A person SHALL be able to change a board's surface, including the default board's, from the same menu as its name and color, and the change SHALL show at once. The surface SHALL fill the page behind the notes and SHALL change with the board when boards are switched. The surface is a pattern, and its color SHALL be chosen apart from it among natural (the pattern's own color), white, amber, sage, teal, indigo, rose and slate; every board starts natural, and the color SHALL be kept per board, the default board's included, and shown in the panel and the preview.

#### Scenario: Choose a surface
- **WHEN** Lena opens the menu of her board "Home" and chooses cork
- **THEN** the page behind the notes of "Home" becomes cork, and her other boards keep their own surfaces

#### Scenario: The default surface
- **WHEN** Lena adds a board
- **THEN** its surface is dots, the same as every board looked before surfaces

#### Scenario: The default board
- **WHEN** Lena chooses chalkboard for her default board
- **THEN** it is kept for that board, and the board she added keeps its own surface

#### Scenario: Switching boards
- **WHEN** Lena goes from "Focus", on dots, to "Home", on cork
- **THEN** the old surface and its notes fade into the new ones, and not at all when the device asks for reduced motion

### Requirement: Everything is readable on every surface
Notes, the header, the board name and the controls on the page SHALL stay readable on every surface, in light and in dark mode, with text meeting the same contrast as on the dots. A surface SHALL NOT change a note's color or paper.

#### Scenario: Dark mode
- **WHEN** Lena opens her chalkboard board in dark mode and then in light mode
- **THEN** the notes, the header text and the board name are legible in both, and the notes are the colors they are everywhere else

### Requirement: Boards can be reached by touch and in any language
On a tablet the boards SHALL come out when the open board's name is tapped and SHALL go away when a board is chosen or something else is tapped, and the tap SHALL NOT also press a note or a board beneath it. In a right-to-left language the boards SHALL open from the side the name is on, and the board menu SHALL read right to left.

#### Scenario: Tap on a tablet
- **WHEN** Lena taps the board name on a tablet and then taps an empty place on the page
- **THEN** the boards come out and then go away, and no note was opened by either tap

#### Scenario: Arabic
- **WHEN** Lena uses the app in Arabic and opens the boards
- **THEN** they come out under the name, aligned with it, and the names and the menu read right to left

### Requirement: Editing a board is easy to find
Every board in the panel SHALL show a pencil that opens that board's editor, always on a touch screen and when the board is hovered or focused otherwise, and the open board's name in the header SHALL have one too. Pressing a board SHALL open it and pressing its pencil SHALL edit it, so choosing and editing are different things.

#### Scenario: Edit a board that is not open
- **WHEN** Lena opens the boards while on "Focus", presses the pencil on "Home" and changes its name
- **THEN** the editor for "Home" opens over the page, the name shows on its preview as she types and is kept, and she is still on "Focus"

#### Scenario: On a phone
- **WHEN** Lena opens the strip on a phone
- **THEN** each flag has a pencil she can press, and the editor opens as a card that fits the screen

### Requirement: The editor is a card with a preview
Editing a board SHALL happen in a card that looks like a board, a frame round its surface with each question on a paper label, and so SHALL adding one, not a menu or a sticky note, that shows a preview of the board with its surface, paper color and name and, below it, the name, the paper color, the surface pattern, the surface color and delete, with delete last and apart from the rest. A change SHALL show on the preview at once and be kept when it is made, without a save button to press.

#### Scenario: Delete is apart
- **WHEN** Lena opens the editor for "Home"
- **THEN** delete is below the other choices and asks her to confirm before anything is removed

#### Scenario: The default board
- **WHEN** Lena opens the editor for the default board
- **THEN** she can change its name, color and surface, and there is no delete

### Requirement: Boards are put in order by dragging
A person SHALL be able to change the order of their own boards by dragging one to a new place among the others in the panel, with a mouse, with a finger held on it for a moment, or with the keyboard. The default board SHALL stay first and SHALL NOT be moved, and no board SHALL be dropped before it. The new order SHALL be kept, SHALL be the order of the panel and of the number keys, and the boards SHALL NOT be moved by the buttons that used to say earlier and later, which are removed.

#### Scenario: Drag with a mouse
- **WHEN** Lena drags "Work" in front of "Home" in the panel
- **THEN** "Work" comes before "Home" in the panel and stays there after a reload

#### Scenario: Hold and drag on a phone
- **WHEN** Lena holds a flag for a moment and drags it along the strip to another place
- **THEN** the flag lifts and the others make room, the strip scrolls when she reaches its edge, and letting go puts it there

#### Scenario: A short touch
- **WHEN** Lena taps a flag, or swipes the strip without holding
- **THEN** a tap opens that board and a swipe scrolls the strip, and nothing is reordered

#### Scenario: The default board
- **WHEN** Lena tries to drag the default board, or to drop another board before it
- **THEN** it does not move and the default board is still first

#### Scenario: Keyboard
- **WHEN** Lena focuses a board in the panel and uses the keyboard to lift it and move it with the arrow keys
- **THEN** the board moves one place at a time, its new place is announced, and Enter keeps it and Escape puts it back

### Requirement: A note can be dragged onto a board
While a note is being dragged, the boards SHALL come out, and dropping the note on one SHALL put it on that board for that person, the same as moving it from its menu. A note dropped anywhere else SHALL be where the drag would have put it before.

#### Scenario: Drop on a board
- **WHEN** Lena drags "Buy milk" over the name, then onto the board "Home" in the panel, and drops it
- **THEN** "Buy milk" is on "Home" and no longer on the board she was on

### Requirement: The panel shows each board's surface
The small board shown for each board SHALL have that board's own surface behind its pinned notes, so the panel is the person's boards in miniature.

#### Scenario: Surfaces in the panel
- **WHEN** Lena has "Home" on cork and "Work" on chalkboard and opens the boards
- **THEN** the small board for "Home" has cork behind its notes and the one for "Work" has chalkboard
