# Proposal

## Why

Every board looks the same: a faint dot grid behind the notes. Boards already have a name and a paper color, but nothing that makes them feel different when you move between them, and the small cork boards in the board panel all show the same plain cork. Alongside that, a few edges of the boards work are rough: the panel has only been tried with a mouse and a phone, and drag and drop and the right-to-left languages were not considered, putting boards in order takes two unlabeled buttons, and the only way to edit a board is to click the highlighted board, which nothing says.

## What Changes

- Each board has a surface, the backdrop behind its notes, chosen from a small set: dots (what every board has today, and the default), cork, chalkboard, grid paper, linen and plain. A person picks it in the board's menu, next to rename and color, and it shows at once.
- The default board's surface is kept on the person's preferences, like its name and color.
- The surface fills the page behind the notes and crossfades with the board when boards are switched.
- The small boards in the panel show each board's own surface behind the pinned notes, so the panel is the real boards in miniature.
- Notes, the header and the board name stay readable on every surface, in light and in dark mode. Chalkboard is dark in both modes.
- The panel works with a finger on a tablet: tapping the name opens it, tapping a board opens that board, and tapping elsewhere closes it, without the tap reaching a note.
- In right-to-left languages the panel opens from the side the name is on, and the board menu and labels read the right way round.
- Boards are found without already knowing about them. The name of the board, "Focus" at first, is always in the header, with one board too, and hovering or touching it opens the panel, which with one board shows that board and a tile to add another. The entry for adding a board in the account menu is removed, so a board is added from the panel only. With one board the header looks as it did, plus the name.
- Editing a board is easy to find and to do. Every board in the panel shows a pencil, always on a touch screen and on hover with a mouse, and so does the board name in the header. It opens an editor card for that board, whether or not it is the open one, in place of the small menu that opens today from the highlighted board. The card shows a live preview of the board and then the name, the color, the surface and a separate delete at the bottom, with changes showing at once.
- Boards are reordered by dragging them in the panel, with a press-and-hold on a phone, and the "Earlier" and "Later" buttons in the board menu go away. The default board stays first.
- A note can be dragged onto a board in the panel to move it there. This is optional and may be left out if it makes the board feel less steady.
- Tests cover the panel: hover and touch to open it, many boards, a long name, one board only, and the order of the pinned notes.

## Capabilities

### New Capabilities

### Modified Capabilities
- `boards`: adding a board moves out of the account menu into the panel, and boards gain a surface that is chosen, kept, shown on the page and in the panel; the panel works by touch and in right-to-left languages; a note can be dragged onto a board.

## Impact

- A migration: a `surface` column on `boards`, and `default_surface` on `board_preferences`, both limited to the known surfaces, with existing rows reading as dots.
- The board's page backdrop, the manage menu (which loses its order buttons), the panel preview and the actions that save a board's look.
- Messages in the three languages for the surface names.
- Notes keep their colors and papers; their contrast against each surface is checked, not changed.
- Nothing about who sees a board changes: boards stay private.
