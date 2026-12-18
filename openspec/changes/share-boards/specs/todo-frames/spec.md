# Spec Delta

## MODIFIED Requirements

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
