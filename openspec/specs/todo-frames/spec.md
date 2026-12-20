# todo-frames Specification

## Purpose
Lets each person mark a todo's note with a frame of their choosing, for priority or any meaning of their own, without changing how the todo looks to others.

## Requirements

### Requirement: Set a frame
Anyone with access to a todo or subtask, including through a board, SHALL be able to choose, change or remove its frame. A frame can also be chosen while creating a todo. Frames SHALL appear on the todo screen and its notes. Changes from a shared board SHALL affect the person's private frame when shared styling is off and the board's shared frame when it is on.

#### Scenario: The choices
- **WHEN** Lena opens the frame picker
- **THEN** it offers marker, dashed, double, photo corners, stitched, postage stamp, rainbow and polaroid borders; stars, flowers, glitter, heart, fire, wax seal, ribbon, moon, sun, butterfly, sunflower, vacation, flight, trip, wedding, sport (soccer), shopping, gift, birthday, party, school and work stickers; and tape, washi tape, paperclip, push pin and binder clip tapes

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

### Requirement: Frames are private
When shared styling is off, a frame MUST be visible only to the person who set it, through the UI and through direct requests to the backend. When shared styling is on, the shared frame SHALL be visible to all board members on that board, while personal frames SHALL remain visible only to their owners. Setting a frame SHALL NOT notify anyone or appear in the todo's activity.

#### Scenario: The other person
- **WHEN** Lena frames a todo shared directly with Sam while shared styling is off
- **THEN** Sam sees no frame, and a direct request by Sam for Lena's personal frames returns nothing

#### Scenario: A shared board member
- **WHEN** Lena frames a todo on a shared board with shared styling enabled
- **THEN** every member sees the shared frame on that board

#### Scenario: A todo one cannot see
- **WHEN** a user tries to frame a todo they are not on and that is not on a board they belong to
- **THEN** nothing is saved

#### Scenario: Deleted
- **WHEN** a framed todo is deleted
- **THEN** its frames are deleted with it

### Requirement: Frames keep notes readable
A frame MUST NOT cover a note's text or controls, and a framed note SHALL name its frame to assistive technology. A frame SHALL be clearly visible against the note it is on, whatever the note's color or paper and in light and in dark mode.

#### Scenario: Tape
- **WHEN** a note with a long title has the tape frame
- **THEN** the whole title and the checkbox remain visible and usable

#### Scenario: Same color as the frame
- **WHEN** a note of any color has any frame
- **THEN** the frame's border and drawings stand out from the note, in light and in dark mode

#### Scenario: Photo corners
- **WHEN** a note has the photo corners frame in dark mode
- **THEN** the corners are not harsher than the rest of the note

#### Scenario: Small notes
- **WHEN** a small note has the washi tape frame
- **THEN** the tape does not cover its title

### Requirement: Frame picker
The frame picker SHALL show the frames in groups of borders, stickers and tapes, each drawn large enough to tell it from the others, with the option for no frame first.

#### Scenario: Choosing
- **WHEN** a user opens the frame choices
- **THEN** each frame is shown in its group, and the photo corners and wax seal are easy to tell apart

#### Scenario: On a phone
- **WHEN** the frame choices are shown on a 375 pixel wide screen
- **THEN** every frame can be reached without scrolling sideways

#### Scenario: Stickers have a border too
- **WHEN** a note has any sticker frame
- **THEN** a border runs around the note as well, in the sticker's own colors and character (a double border for the seal, a glow for the moon), two palm trees on the top right corner for the vacation; two linked rings for the wedding, and the butterfly brings its own place (an old-fashioned ink and color corner ornament of roses, buds and leaves in the bottom left)

### Requirement: A new note keeps its look on a shared board
The system SHALL give a note made on a shared board the frame it was made with. When shared styling is enabled on the board, that frame SHALL be the board's for every member; otherwise it SHALL be the maker's own.

#### Scenario: Shared styling on
- **WHEN** Sam writes a new note on a shared board with shared styling enabled and chooses the stars frame
- **THEN** every member sees the note with the stars frame

#### Scenario: Shared styling off
- **WHEN** Sam does the same on a shared board with shared styling off
- **THEN** only Sam sees the frame

### Requirement: Frames that say what a note means
The system SHALL offer four sticker frames that carry a meaning: urgent (a red exclamation mark), idea (a lightbulb), done (a green tick) and deadline (a clock). They SHALL be available wherever frames are chosen, in the sticker group, and SHALL behave like the other sticker frames.

#### Scenario: Choosing urgent
- **WHEN** Lena opens the frame picker on "book venue"
- **THEN** the sticker group offers urgent, idea, done and deadline, each drawn large enough to tell apart

#### Scenario: Marking a note urgent
- **WHEN** Lena chooses the urgent frame while shared styling is off
- **THEN** the note shows a red exclamation mark on a corner and a red border, and only Lena sees it

#### Scenario: On a shared board
- **WHEN** the board shares styling and Lena chooses the deadline frame
- **THEN** everyone viewing the board sees the clock

#### Scenario: Readable
- **WHEN** a note has any of the four frames
- **THEN** its title and text stay readable and are not covered

#### Scenario: Names
- **WHEN** the language is Spanish or Arabic
- **THEN** the four frames have names in that language
