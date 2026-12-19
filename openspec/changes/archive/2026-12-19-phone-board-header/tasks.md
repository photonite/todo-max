## 1. Header

- [x] 1.1 Hide the wordmark text under 640px in the header and show the board's name with its tape, cut with an ellipsis
- [x] 1.2 Do the same in the board skeleton so the header does not jump

## 2. Panel

- [x] 2.1 Remove the phone-only styles of the strip and the hidden previews, and apply the panel rules at every width, as a large centered card over a dimming shadow on a phone, two tiles to a row
- [x] 2.2 Open it by touching the name, with no timer: close on choosing a board, tapping outside or Escape, and lock scrolling underneath
- [x] 2.3 Remove the edge hint tab and the bottom name tab
- [x] 2.4 Larger touch target for the pencil, and ordering by long press

## 3. Check

- [x] 3.1 Check at 375px and 320px with one board, three boards and twelve boards with long names: previews shown, nothing over the footer
- [x] 3.2 Check the wide screen is unchanged
- [x] 3.3 Update the boards tests and `docs/features.md`

## 4. Emoji in board names

- [x] 4.1 Add the emoji picker to the new-board and rename fields, and count the name limit by character (shared `nameLength` and `clipName`)
- [x] 4.2 Test the counting and clipping

## 5. Header room

- [x] 5.1 Keep truncated emoji whole (room around clipped text with emoji)
- [x] 5.2 Move the sort and pin choices into the search panel on a phone
- [x] 5.3 Make the logo and the new-note pad one button on a phone, with a plus that turns into a smile while the note is open, and link the logo and wordmark to the default board on wide screens
- [x] 5.4 Let a long board name run onto a second line below on a phone, with its first line level with the other things in the header
