# Spec Delta

## ADDED Requirements

### Requirement: Instant style changes
Choosing a color, paper, size or frame on an open note SHALL show on the note at once, before the save finishes, and SHALL NOT disable the look panel or the other controls of the note while it saves. Saves SHALL be applied in the order chosen for each setting of a note, so the last choice made is the one kept.

#### Scenario: Choosing quickly
- **WHEN** a user taps pink, then blue, then green in quick succession
- **THEN** the note shows each choice as it is tapped, no control is disabled, and the saved color is green

#### Scenario: A save fails
- **WHEN** a style save is rejected or cannot be completed
- **THEN** the note goes back to its previous look and a message says the change was not saved

#### Scenario: Saving in progress
- **WHEN** a style save is pending
- **THEN** a small mark on the look button shows that it is saving, and the look panel stays usable
