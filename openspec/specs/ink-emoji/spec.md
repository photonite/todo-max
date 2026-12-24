# ink-emoji Specification

## Purpose
Gives emoji a consistent colored OpenMoji look without changing the text that is stored.

## Requirements

### Requirement: Drawn emoji set
The system SHALL draw supported emoji in the Papelito paper style where the Papelito set has a drawing, including emoji in user-written content. It SHALL draw every other emoji in OpenMoji's color style. Emoji in neither set SHALL be shown as the device draws them.

#### Scenario: In the set
- **WHEN** a comment contains 🎉
- **THEN** it is shown as the Papelito party popper, in color

#### Scenario: Outside the set
- **WHEN** a comment contains an emoji the Papelito set does not draw
- **THEN** it is shown using its OpenMoji drawing

#### Scenario: Every offered emoji is drawn by Papelito
- **WHEN** a user opens the emoji picker
- **THEN** every emoji it offers is shown as its Papelito drawing

#### Scenario: Assistive technology
- **WHEN** a screen reader reads text containing a drawn emoji
- **THEN** the emoji is announced

### Requirement: Where emoji are drawn
The system SHALL draw supported emoji in displayed app content, including notifications, comments, titles and descriptions. Editable fields SHALL retain native emoji rendering. It MUST NOT change what is stored: the text keeps the ordinary emoji characters.

#### Scenario: Title on the board
- **WHEN** a todo is titled "pack for ✈️"
- **THEN** its note shows the drawn plane

#### Scenario: Editing
- **WHEN** a user edits a description that contains 🏠
- **THEN** the field uses native emoji rendering, contains the ordinary 🏠 character, and saving without changes leaves the description unchanged

#### Scenario: Notification
- **WHEN** a notification contains a supported emoji
- **THEN** it uses that emoji's drawing: Papelito where the set has one, otherwise OpenMoji

#### Scenario: Text input remains usable
- **WHEN** a user edits text containing supported emoji
- **THEN** cursor movement, selection, text input and assistive technology continue to work without changing the saved characters

### Requirement: Emoji picker
The system SHALL offer a localized, grouped picker with popular drawn emoji and emoji useful for planning, work, study, vacation, travel, parties and camping wherever a comment, a todo's title or a description is written. Choosing one SHALL insert it at the cursor. The picker SHALL be usable with a keyboard and fit a 375 pixel wide screen.

#### Scenario: Insert in the middle
- **WHEN** a user places the cursor between two words and picks 🍕
- **THEN** 🍕 is inserted there and the rest of the text is unchanged

#### Scenario: Title of a new todo
- **WHEN** a user writing a new todo opens the picker beside the title and picks 🎂
- **THEN** 🎂 is inserted in the title

#### Scenario: Editing a comment
- **WHEN** a user edits their comment
- **THEN** a picker is available for that field

#### Scenario: Keyboard
- **WHEN** a user opens the picker with the keyboard and presses Escape
- **THEN** the picker closes, focus returns to the input and the todo stays open

#### Scenario: Planning a trip
- **WHEN** a user opens the picker for a vacation or camping task
- **THEN** relevant travel and camping emoji are available in labeled groups

### Requirement: Mobile emoji picker presentation
On phones the shared emoji picker SHALL use a full-width bottom-sheet layout with rounded top corners and safe-area padding, matching the board style panel. On larger screens, it SHALL remain positioned relative to its trigger.

#### Scenario: Phone presentation
- **WHEN** a user opens an emoji picker on a 375px phone
- **THEN** the panel spans the viewport width at the bottom, has rounded top corners and respects the safe-area inset, like the board style panel
