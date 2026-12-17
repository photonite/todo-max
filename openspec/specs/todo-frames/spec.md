# todo-frames Specification

## Purpose
Lets each person mark a todo's note with a frame of their choosing, for priority or any meaning of their own, without changing how the todo looks to others.

## Requirements

### Requirement: Set a frame
Anyone on a todo or subtask SHALL be able to give it one frame out of marker, dashed, tape, double, stars, flowers, glitter, paperclip, washi tape, fire, heart, photo corners, wax seal and coffee stain, change it, or remove it, from the todo's screen. A frame can also be chosen while creating a todo. The frame SHALL be shown on the todo's screen and on its note wherever it has one.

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
A frame MUST NOT cover a note's text or controls, and a framed note SHALL name its frame to assistive technology.

#### Scenario: Tape
- **WHEN** a note with a long title has the tape frame
- **THEN** the whole title and the checkbox remain visible and usable
