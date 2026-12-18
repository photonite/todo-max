## MODIFIED Requirements

### Requirement: Create from the list
The system SHALL offer creating a card through a control drawn as a pad of sticky notes in the list's header, which stays in view as the list scrolls. It SHALL offer a todo and a note. A todo opens a form for the title, description and due date, and a note a form for the title and description. The pad's top sheet SHALL be the color the form starts with.

#### Scenario: Successful creation
- **WHEN** a user opens the form and submits a valid todo
- **THEN** the form closes and the todo appears in the list

#### Scenario: Validation failure
- **WHEN** the submitted todo fails validation
- **THEN** the form stays open with what they typed and the validation message

#### Scenario: Dismissed
- **WHEN** a user dismisses the form without submitting
- **THEN** no todo is created

#### Scenario: Long list
- **WHEN** a user has scrolled to the bottom of a long list
- **THEN** the pad is still in view and opens the form

#### Scenario: Next color
- **WHEN** the pad's top sheet is pink and a user opens it and submits without choosing a color
- **THEN** the new todo is pink

#### Scenario: Reduced motion
- **WHEN** a user who prefers reduced motion presses the pad
- **THEN** the form opens without the tear-off animation

#### Scenario: Choosing a note
- **WHEN** a user presses the pad and chooses a note
- **THEN** the form has no due date, and the card created is a note
