## MODIFIED Requirements

### Requirement: Notes in dark mode
In dark mode a note SHALL keep its color as a deeper version of the same hue that still looks like that color, not a greyed or dusty one, with dark text and icons on it that meet the contrast requirement. The page around the notes SHALL be dark.

#### Scenario: A yellow note at night
- **WHEN** a user in dark mode looks at a yellow note
- **THEN** it is recognisably yellow paper with dark writing on it

#### Scenario: Icons on a note
- **WHEN** a note with a due date, comments and subtasks is shown in dark mode
- **THEN** its icons and checkboxes are as legible as in light mode

#### Scenario: Orange and green at night
- **WHEN** a user in dark mode looks at an orange note and a green one
- **THEN** they read as orange and green, not as tan and grey, and each is clearly distinct from the other notes
