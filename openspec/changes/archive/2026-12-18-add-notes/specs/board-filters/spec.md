## MODIFIED Requirements

### Requirement: Filter by status
The system SHALL let a user show only the todo cards that are to do, doing or done, or only cards that are notes, in any combination. To do covers open and accepted, doing covers in progress. Each choice SHALL show how many cards it matches. Done todos SHALL be hidden unless done is selected. A card that is a note has no status, so it matches only the Notes choice: with no choice selected every note is shown, and with a choice selected notes are hidden unless Notes is among them.

#### Scenario: Only what is in progress
- **WHEN** a user selects doing
- **THEN** only notes of todos that are in progress are shown

#### Scenario: Only done
- **WHEN** a user selects done
- **THEN** the done todos are shown

#### Scenario: By default
- **WHEN** a user opens their board with no filters on
- **THEN** done notes are not shown, there is no separate Done section, and the cards that are notes are shown

#### Scenario: Only the notes
- **WHEN** a user selects Notes
- **THEN** only the cards that are notes are shown

#### Scenario: A status hides notes
- **WHEN** a user selects to do
- **THEN** the cards that are notes are not shown
