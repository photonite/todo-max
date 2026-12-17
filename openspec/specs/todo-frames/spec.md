# todo-frames Specification

## Purpose
Lets each person mark a todo's note with a frame of their choosing, for priority or any meaning of their own, without changing how the todo looks to others.

## Requirements

### Requirement: Set a frame
Anyone on a todo or subtask SHALL be able to give it one frame from the picker (borders, stickers and tapes), change it, or remove it, from the todo's screen. A frame can also be chosen while creating a todo. The frame SHALL be shown on the todo's screen and on its note wherever it has one.

#### Scenario: The choices
- **WHEN** Alaa opens the frame picker
- **THEN** it offers marker, dashed, double, photo corners, stitched, postage stamp, rainbow and polaroid borders; stars, flowers, glitter, heart, fire, wax seal, ribbon, moon, sun, butterfly, sunflower, vacation, flight, trip, wedding, sport (soccer), shopping, gift, birthday, party, school and work stickers; and tape, washi tape, paperclip, push pin and binder clip tapes

#### Scenario: Marking a todo
- **WHEN** Alaa selects the marker frame on "book venue"
- **THEN** "book venue" has a marker frame on Alaa's board and on its screen, without a reload

#### Scenario: While creating
- **WHEN** Alaa picks the heart frame while writing a new todo
- **THEN** the note being written shows it, and the created todo has it

#### Scenario: Removing it
- **WHEN** Alaa selects no frame
- **THEN** the note has no frame

#### Scenario: A member
- **WHEN** Sam is a member of a todo owned by Alaa
- **THEN** Sam can frame it, though Sam cannot change its color or paper

### Requirement: Frames are private
A frame MUST be visible only to the person who set it, through the UI and through direct requests to the backend. Setting one SHALL NOT notify anyone or appear in the todo's activity.

#### Scenario: The other person
- **WHEN** Alaa frames a todo shared with Sam
- **THEN** Sam sees no frame, and a direct request by Sam for Alaa's frames returns nothing

#### Scenario: A todo one cannot see
- **WHEN** a user tries to frame a todo they are not on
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
