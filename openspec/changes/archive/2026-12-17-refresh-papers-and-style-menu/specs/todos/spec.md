## MODIFIED Requirements

### Requirement: Note color and paper
Every todo SHALL have a color, one of yellow, pink, blue, green, orange or lilac, and a paper, one of plain, kraft, crumpled, vertical stripes, horizontal stripes, checks, polka dots, diagonal stripes, waves, confetti, grain, starry, hearts, linen, leaves or clouds. Its owner chooses both when creating it and can change either from the style control on the todo's screen, without entering edit mode. Everyone involved sees the same.

#### Scenario: Created without choosing
- **WHEN** a user creates a todo without touching the pickers
- **THEN** it is created on plain paper in the randomly chosen color the form was showing

#### Scenario: Choosing while creating
- **WHEN** a user selects pink and horizontal stripes in the new-todo form
- **THEN** the form previews a pink striped note, and the created todo is pink with horizontal stripes

#### Scenario: A new paper
- **WHEN** a user selects kraft in the new-todo form
- **THEN** the form previews a note on kraft paper, and the created todo is on kraft paper for everyone involved

#### Scenario: Changing later
- **WHEN** the owner selects blue on a todo's screen
- **THEN** the note is blue for the owner and for every member, without a reload

#### Scenario: Invalid value
- **WHEN** a request sets a color or paper outside the allowed values
- **THEN** nothing is saved

#### Scenario: Existing todos
- **WHEN** a user opens a todo created before notes had colors
- **THEN** it has one of the six colors and plain paper

## ADDED Requirements

### Requirement: Style menu
The style control SHALL show its choices in labeled groups for color, paper, size and frame, with the same kind of mark for the current choice in every group, and each choice SHALL keep an accessible name. The size choices SHALL show a small, a normal and a large note. In dark mode the menu SHALL use a dark surface.

#### Scenario: Reading it
- **WHEN** a user opens the style control
- **THEN** each group has a label, and the current color, paper, size and frame are each marked the same way

#### Scenario: Dark mode
- **WHEN** a user in dark mode opens the style control
- **THEN** the menu is dark and no brighter than the notes around it

#### Scenario: On a phone
- **WHEN** the style control is open on a 375 pixel wide screen
- **THEN** every choice can be reached without scrolling sideways and is at least 24 by 24 pixels
