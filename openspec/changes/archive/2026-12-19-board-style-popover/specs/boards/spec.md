# Spec Delta

## MODIFIED Requirements

### Requirement: A board has a surface
Each board SHALL have a surface, the backdrop behind its notes, chosen from dots, grid paper, ruled paper, linen, cork, wood, bamboo, felt, glass, styrofoam, baize, chalkboard and plain, drawn in files apart from the styles and fitting the color mode. A new board and every board that existed before SHALL have dots. A person SHALL be able to change a board's surface, including the default board's, from the board style popover, and the change SHALL show at once. The surface SHALL fill the page behind the notes and SHALL change with the board when boards are switched. The surface is a pattern, and its color SHALL be chosen apart from it among natural (the pattern's own color), white, amber, sage, teal, indigo, rose and slate; every board starts natural, and the color SHALL be kept per board, the default board's included, and shown in the panel and the preview.

#### Scenario: Choose a surface
- **WHEN** Lena opens the style popover for her board "Home" and chooses cork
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

### Requirement: The editor is a card with a preview
Board editing and creation SHALL use framed board cards, not menus or sticky notes. Previews SHALL show the surface, paper color and name. Each card SHALL offer the name and one style control; non-default boards SHALL show delete last and apart. The style control SHALL open a compact note-panel-like popover for board color, surface pattern and tint. Choices SHALL update previews immediately; existing boards SHALL save immediately and Add Board on submission.

#### Scenario: Delete is apart
- **WHEN** Lena opens the editor for "Home"
- **THEN** delete is below the other choices and asks her to confirm before anything is removed

#### Scenario: The default board
- **WHEN** Lena opens the editor for the default board
- **THEN** she can change its name, color and surface, and there is no delete

#### Scenario: Style without renaming
- **WHEN** a person who can manage an existing board opens its editor without choosing to rename the board
- **THEN** its style control is available and opens the board style popover

#### Scenario: Style while adding a board
- **WHEN** a person creates a board and opens its style control
- **THEN** the same popover offers the board color, surface pattern and surface color

#### Scenario: Closing the style popover
- **WHEN** the style popover is open and a person presses Escape or clicks outside it
- **THEN** only the popover closes, leaving the board editor or Add Board form open

#### Scenario: Existing board choices are saved
- **WHEN** a person changes a style choice on an existing board
- **THEN** the preview updates and the choice is saved immediately

#### Scenario: New board choices are drafts
- **WHEN** a person changes a style choice while adding a board
- **THEN** the preview updates and the choice is included when the board is submitted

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
- **WHEN** Sam, on a phone, opens the search panel
- **THEN** the sort choices and the pin choices are in it, and the header has no sort button

#### Scenario: Wider board title on desktop
- **WHEN** Lena opens a long board name on a desktop
- **THEN** the header title can use up to 20rem before truncating

## ADDED Requirements

### Requirement: Board forms use heading name fields
The Add Board form SHALL place its name input in the heading row. Both board forms SHALL match the note title field's styling and include an emoji picker.

#### Scenario: Add a board name
- **WHEN** a person opens Add Board
- **THEN** the name input appears in the heading row with the style and close controls

### Requirement: Existing board names are edited in place
The existing-board heading SHALL display only the board name, without a "Board:" prefix. Selecting the edit action SHALL replace the displayed name with a focused input in the same position. Non-empty name changes SHALL save on Enter or blur, and the style control SHALL remain available while the input is active.

#### Scenario: Edit a board name in place
- **WHEN** a manager selects the edit pencil for a board
- **THEN** the name becomes a focused input in the heading, and its style control remains available

#### Scenario: Save an in-place name edit
- **WHEN** a manager presses Enter or leaves the name input after changing it to a non-empty value
- **THEN** the new name is saved

### Requirement: Board sheets align their close actions
The close button for an existing board editor and the Add Board form SHALL appear in the same heading row as that form's other actions.

#### Scenario: Close the board editor
- **WHEN** a manager opens an existing board editor
- **THEN** its close button aligns in the heading row with the name-edit and style controls

#### Scenario: Close Add Board
- **WHEN** a person opens Add Board
- **THEN** its close button aligns in the heading row with the style control
