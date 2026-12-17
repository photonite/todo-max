# Spec Delta

## MODIFIED Requirements

### Requirement: List own todos
The system SHALL show a signed-in user the todos they own and the todos shared with them that they accepted. They are shown as a board of sticky notes. Todos that are not done come first, and done todos are grouped in a collapsed "Done" section below them. Within each, the todos the user pinned come first and the rest after, each newest first. A due date does not affect the order.
#### Scenario: Pinned and unpinned todos
- **WHEN** a user has pinned an older todo that is not done and opens their list
- **THEN** that todo appears above newer unpinned todos

#### Scenario: User has todos
- **WHEN** a user with several todos that are not done opens their list
- **THEN** all of them are shown, newest first, one note each with its title, any due date, and the owner's photo if it is someone else

#### Scenario: User has no todos
- **WHEN** a user with no todos opens their list
- **THEN** an empty state invites them to create one

#### Scenario: Accepted todo
- **WHEN** a user has accepted a todo shared by someone else
- **THEN** it appears in their list with the owner's photo left of the title, and the owner's name available to assistive technology

#### Scenario: Shared-out todo
- **WHEN** one or more people have joined a todo the user owns
- **THEN** it appears in the owner's list with the members' photos, abbreviated to a count when there are more than three

#### Scenario: Done todos
- **WHEN** a user with three done todos opens their list
- **THEN** those todos are behind a collapsed "Done (3)" section below the rest, which the user can expand

#### Scenario: Pinned and done
- **WHEN** a pinned todo is marked done
- **THEN** it moves into the Done section, above the unpinned done todos

#### Scenario: Completing and reopening from the list
- **WHEN** a user uses a note's completion control
- **THEN** the todo is marked done or reopened without its screen opening

### Requirement: Create from the list
The system SHALL offer creating a todo through a control drawn as a pad of sticky notes in the list's header, which stays in view as the list scrolls. It opens a form for the title, description and due date. The pad's top sheet SHALL be the color the form starts with.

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

### Requirement: People on a board note
A note owned by someone other than the viewer SHALL show the owner's photo. A note the viewer owns SHALL NOT show the viewer's photo. The photos of the other members, apart from the viewer, SHALL be shown on the note. Who a todo is from or shared with SHALL remain available as text to assistive technology.

#### Scenario: Own todo
- **WHEN** a user sees one of their own todos on the board
- **THEN** their own photo is not on the note

#### Scenario: Accepted todo
- **WHEN** a user sees a todo they accepted from Alaa
- **THEN** Alaa's photo is on the note, and no "From Alaa" text is printed

## ADDED Requirements

### Requirement: Compact notes
A note's completion control SHALL be beside the start of its title, and a note SHALL be no taller than its content needs, above a small minimum.

#### Scenario: A short todo
- **WHEN** a todo has a two-word title and nothing else
- **THEN** its note shows the checkbox and the title on the same line, with no empty row below them

### Requirement: Writing a new todo on its note
The form for a new todo SHALL be drawn as the sticky note it will become, in the color and paper currently chosen, with the title focused when it opens. Color and paper SHALL be chosen with named swatches on that note.

#### Scenario: Choosing a look while writing
- **WHEN** a user picks pink and lined while writing a new todo
- **THEN** the note they are writing on becomes pink lined paper
- **AND** the saved todo has that color and paper

### Requirement: No way back while editing
While a todo or subtask is being edited, its screen SHALL NOT show a back control. Saving or cancelling brings it back.

#### Scenario: Editing
- **WHEN** a user selects Edit on a todo
- **THEN** the back control is hidden until the edit is saved or cancelled
