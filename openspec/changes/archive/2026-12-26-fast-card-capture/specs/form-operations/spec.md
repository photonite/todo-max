# Spec Delta

## MODIFIED Requirements

### Requirement: A draft card is created by its submission
A draft card SHALL be created by its submission, with Enter in the title or its submit control, and by nothing before it; leaving a field SHALL NOT create it. Dismissing a draft SHALL create nothing. A submitted draft SHALL close at once and the note SHALL show on the board while it saves. Its card SHALL open on its own screen, drawn from what was written, only when the person submitted it to open.

#### Scenario: Leaving the title
- **WHEN** a person moves from a draft's title to its description
- **THEN** no card is created

#### Scenario: Dismissing a draft
- **WHEN** a person dismisses a draft they have not submitted
- **THEN** no card is created

#### Scenario: Enter stays on the board
- **WHEN** a person presses Enter in a draft's title, or uses its submit control
- **THEN** the draft closes, the note shows on the board while it saves, and the board stays open

#### Scenario: The card opens at once
- **WHEN** a person submits a draft to open it and the save is slow
- **THEN** the card's screen is open straight away with the title, description, due date and look they wrote, without bars standing in for content, and its panels appear when the save lands

#### Scenario: A draft that cannot be saved
- **WHEN** a person submits a draft with no title, by any of its ways of submitting
- **THEN** the draft stays open with the reason and nothing is created

#### Scenario: The save fails
- **WHEN** a draft's save fails, whether or not its card was opened
- **THEN** the save activity note shows the failure and Recover draft reopens the draft with what was written

## ADDED Requirements

### Requirement: A submitted draft can make room for another
A draft SHALL be submittable to write another card, with Cmd or Ctrl and Enter in any of its fields or a control for it. The card SHALL be created as for any submission, and the same sheet SHALL stay open as a fresh draft: empty fields, no due date, the look of the next note on the pad, the kind kept, and the title focused. A save landing or failing for an earlier card SHALL NOT close or change the fresh draft, and a fresh draft left empty SHALL close without asking.

#### Scenario: Write another
- **WHEN** Lena types "Buy milk" and presses Cmd+Enter
- **THEN** "Buy milk" is on the board while it saves, and the sheet shows an empty draft of the same kind, in a new color, with the title focused

#### Scenario: Earlier save lands
- **WHEN** Lena has started typing a second card and the first card's save lands
- **THEN** the second draft is unchanged and still open

#### Scenario: Earlier save fails
- **WHEN** the first card's save fails while Lena writes a second
- **THEN** the save activity note shows the failure and Lena's second draft is unchanged

#### Scenario: Done writing
- **WHEN** Lena has written another card and then closes the empty fresh draft
- **THEN** it closes without asking and no extra card is created

#### Scenario: Not saveable
- **WHEN** Lena presses Cmd+Enter on a draft with no title
- **THEN** the draft stays open with the reason and nothing is created
