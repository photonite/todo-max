# Spec Delta

## MODIFIED Requirements

### Requirement: Set a frame
Anyone with access to a todo or subtask, including through a board, SHALL be able to choose, change or remove its frame. A frame can also be chosen while creating a todo. Frames SHALL appear on the todo screen and its notes. Changes from a shared board SHALL affect the person's private frame when shared styling is off and the board's shared frame when it is on.

#### Scenario: The choices
- **WHEN** Lena opens the frame picker
- **THEN** it offers marker, dashed, double, photo corners, stitched, postage stamp, rainbow and polaroid borders; stars, flowers, glitter, heart, fire, wax seal, ribbon, moon, sun, butterfly, sunflower, vacation, flight, trip, wedding, sport (soccer), shopping, gift, birthday, party, school and work stickers; urgent, idea, done and deadline stickers; home, cleaning, plant, key, paw, cat, piggy bank, health, gym, coffee, pizza, calendar, call, mail, place, car, shopping cart, book, movie, music, camera, trophy, rocket, christmas, snow, rain and rainbow stickers; and tape, washi tape, paperclip, push pin and binder clip tapes

#### Scenario: Marking a todo
- **WHEN** Lena selects the marker frame on "book venue" while shared styling is off
- **THEN** "book venue" has a marker frame on Lena's board and on its screen, without a reload

#### Scenario: While creating
- **WHEN** Lena picks the heart frame while writing a new todo
- **THEN** the note being written shows it, and the created todo has it

#### Scenario: Removing it
- **WHEN** Lena selects no frame
- **THEN** the note has no frame

#### Scenario: A member
- **WHEN** Sam is a direct member of a todo owned by Lena
- **THEN** Sam can frame it, though Sam cannot change its color or paper

#### Scenario: A board member changes the shared frame
- **WHEN** a board member changes a card's frame while shared styling is enabled
- **THEN** every member sees that frame on the shared board

#### Scenario: A board member changes a personal frame
- **WHEN** a board-only member changes a card's frame on a shared board while shared styling is off
- **THEN** their personal frame changes without changing what other members see

### Requirement: Frame picker
The frame picker SHALL show every frame together in one compact grid, with the option for no frame first and the rest in the order of their groups: borders, stickers, for your plans, what it means, everyday, out and about, fun, seasons and weather, and tapes. It SHALL draw each frame large enough to tell it from the others, with no headings or dividers between the groups.

#### Scenario: Choosing
- **WHEN** a user opens the frame choices
- **THEN** every frame is shown in one grid, in group order with no separation, and the photo corners and wax seal are easy to tell apart

#### Scenario: On a phone
- **WHEN** the frame choices are shown on a 375 pixel wide screen
- **THEN** the frames and papers wrap into rows, and every one can be reached without scrolling sideways

#### Scenario: Stickers have a border too
- **WHEN** a note has any sticker frame
- **THEN** the frame is only its sticker on the top right corner, with no line, glow or shaped edge around the note
- **AND** where a frame needs more it brings a second sticker, mostly outside the bottom left corner and clear of the text, that adds to the first rather than repeating it: two palm trees for the vacation, postage stamps for the flight, a rose for the butterfly, holly for Christmas, a diploma for school, a balloon for the party, a party hat for the birthday, yarn for the cat, a bone for the paw, a rain boot for the rain, a planet for the rocket, a record for music, stars for the moon and a medialuna for coffee

#### Scenario: Plain borders are one clean line
- **WHEN** a note has the marker, dashed, double, stitched, stamp, rainbow or polaroid frame
- **THEN** it is a single thin line just inside the note's edge (the polaroid keeps a narrow white mat with a deeper bottom), with no shadow or extra outline

#### Scenario: Rainbow border and rainbow sticker
- **WHEN** a user looks at the rainbow border and the rainbow sticker in the picker
- **THEN** they sit in different groups, have different names in every language, and are easy to tell apart

## ADDED Requirements

### Requirement: Everyday sticker frames
The system SHALL offer 27 more sticker frames, grouped as follows. Everyday: home, cleaning, plant, key, paw, cat, piggy bank, health, gym, coffee and pizza. Out and about: calendar, call, mail, place, car, shopping cart and book. Fun: movie, music, camera, trophy and rocket. Seasons and weather: christmas, snow, rain and rainbow. They SHALL behave like the other sticker frames.

#### Scenario: Choosing one
- **WHEN** Lena chooses the paw frame on "vet at 5" while shared styling is off
- **THEN** the note shows the paw sticker on its corner and a border in the sticker's colors, and only Lena sees it

#### Scenario: Saved
- **WHEN** Lena reloads the board after choosing the rocket frame
- **THEN** the note still has the rocket frame

#### Scenario: On a shared board
- **WHEN** the board shares styling and Lena chooses the christmas frame
- **THEN** everyone viewing the board sees it

#### Scenario: Names
- **WHEN** the language is Spanish or Arabic
- **THEN** each new frame and each new group has a name in that language

#### Scenario: Readable
- **WHEN** a note has any of the new frames, in light or dark mode
- **THEN** its title and controls stay visible and the sticker stands out from the note

### Requirement: Sticker drawings
Every sticker and tape frame SHALL be drawn with its Papelito paper drawing, on the note and in the picker, and the drawing SHALL stay sharp at every note size.

#### Scenario: Existing sticker
- **WHEN** a note has the gift frame
- **THEN** its corner shows the Papelito gift drawing, not the OpenMoji one

#### Scenario: Tape
- **WHEN** a note has the washi tape frame
- **THEN** the tape is the Papelito washi drawing

#### Scenario: Picker sample
- **WHEN** a user opens the frame picker
- **THEN** each sticker sample shows the same drawing its note will show
