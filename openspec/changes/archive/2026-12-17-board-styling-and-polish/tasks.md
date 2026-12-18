## 1. Database

- [x] 1.1 Add `surface` to `boards` (default dots, checked) and `default_surface` to `board_preferences` (checked, null meaning dots), allow updating `surface`, and test them with pgTAP, including that another person cannot change it

## 2. Surfaces

- [x] 2.1 Add the list of surfaces and `isSurface` beside the colors, with a unit test
- [x] 2.2 Draw the six surfaces in CSS as `[data-surface]` classes, and the variables that give text on the backdrop its color on each
- [x] 2.3 Draw the surface as a layer behind the notes in the board's page, inside the crossfade
- [x] 2.4 Make the small boards in the panel use the same classes, and load each board's surface for them

## 3. Editing a board and choosing a surface

- [x] 3.1 Add the action that saves a board's surface, for a custom board and for the default one
- [x] 3.2 Add a pencil to every board in the panel and to the name in the header, always visible on touch, and keep pressing the board itself for opening it
- [x] 3.3 Replace the menu with an editor card that looks like a board (frame, surface, paper labels; the add form too) with a live preview and the name, paper color, surface pattern, surface color (`surface_tint`, `default_surface_tint`, six tints, migration and pgTAP) and a separate delete with confirmation, for any board and for the default one without delete, with each surface shown as a small swatch named in the three languages
- [x] 3.4 Check the header, the board name, the footer and the empty board for contrast on every surface in light and dark mode

## 4. Polish

- [x] 4.0 Show the board name in the header and on the phone tab with only the default board, and open the panel from it with the default board and a tile to add another, and remove the entry for adding a board from the account menu
- [ ] 4.1 Close the panel when something else is tapped, without the tap reaching a note, and anchor it to the name on a tablet
- [ ] 4.2 Anchor the panel to the name's start side in right-to-left languages, and make the menu and labels read right to left
- [ ] 4.3 Make the boards in the panel sortable by dragging, with a mouse, a held finger and the keyboard, in the grid on a desktop and along the strip on a phone, with auto-scroll, the default board fixed first and the order kept
- [x] 4.4 Replace the order buttons in the board menu and their action with the one action that saves the new order, and remove the old messages
- [ ] 4.5 Open the panel while a note is dragged and drop on a board to move it there, or leave it out if it makes dragging less steady

## 5. Tests and specs

- [ ] 5.1 Browser tests for the panel: opening by hover and by touch, reordering by mouse, by hold and by keyboard, a tap and a swipe not reordering, the default board staying first, closing, many boards, a long name, one board only, the order of the pinned notes, and the surface in the panel
- [ ] 5.2 Browser tests for the pencil and the editor (a board that is not open, the default board, delete apart and confirmed, a phone) and for choosing a surface, that it persists, that it crossfades, and that notes and text stay legible in light and dark
- [ ] 5.3 Run the whole check, then sync the spec and archive
