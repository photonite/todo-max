# Spec Delta

## MODIFIED Requirements

### Requirement: Writing a new todo on its note
The form for a new todo SHALL be drawn as the sticky note it will become, in the color and paper currently chosen, with the title focused when it opens. The note's look SHALL be chosen in the look panel, opened from one icon button in the top row of the form.

#### Scenario: Choosing a look while writing
- **WHEN** a user picks pink and lined while writing a new todo
- **THEN** the note they are writing on becomes pink lined paper
- **AND** the saved todo has that color and paper

## ADDED Requirements

### Requirement: Look panel
A note's color, paper, size and frame SHALL be chosen in one white panel, the same for a new note and for an existing one: colors and sizes on one row, then papers, then every frame on the same grid as the papers. It SHALL rise from the bottom of the screen on a phone. Closing it by tapping outside or by Escape SHALL leave the form open. Only the owner SHALL see colors and papers on an existing note.

#### Scenario: One icon on both
- **WHEN** a user writes a new note or opens an existing one
- **THEN** the look button is a small sticky note showing the chosen color, paper, size and frame, with a brush overlapping its corner
- **AND** it sits to the right of the todo/note icon, set apart by a divider

#### Scenario: Closing the panel
- **WHEN** the look panel is open on a new-note form and the user taps outside it or presses Escape
- **THEN** only the panel closes and the form stays open

#### Scenario: Close button clear of a frame
- **WHEN** a corner frame such as a ribbon is chosen on a new note
- **THEN** the close button stays in line with the top row of buttons and is not covered by the frame
