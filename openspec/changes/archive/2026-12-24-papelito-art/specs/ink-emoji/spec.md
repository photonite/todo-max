# Spec Delta

## MODIFIED Requirements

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
