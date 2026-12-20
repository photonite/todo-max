# Spec Delta

## ADDED Requirements

### Requirement: Loading feedback after the first load
When a person's own action makes the app fetch data (navigating or the refresh after a change), the system SHALL show a loading sticky note, separate from the saving note, once the fetch has taken more than 400 milliseconds, and SHALL remove it when the data has arrived or the fetch has failed.

#### Scenario: Slow navigation
- **WHEN** a person opens a page and the server takes more than 400 milliseconds
- **THEN** a loading sticky note shows on the left until the page arrives

#### Scenario: Fast fetch
- **WHEN** the data arrives within 400 milliseconds
- **THEN** no indicator appears

#### Scenario: Saving and loading together
- **WHEN** a save and a fetch are both in progress
- **THEN** the saving note keeps showing the number of pending saves and the loading note appears beside it, neither hiding the other

#### Scenario: Other people's changes
- **WHEN** the app refreshes because someone else changed something
- **THEN** no loading indicator appears

### Requirement: Content dims where data is arriving
While a fetch started by the person's own action is slow, the content that will be replaced SHALL stay in place, dimmed, with soft placeholder lines showing more is coming, so the page does not jump.

#### Scenario: Activity and comments
- **WHEN** a note's activity and comments are being refreshed and it takes more than 400 milliseconds
- **THEN** the existing rows are dimmed and soft placeholder lines show where new ones will appear

#### Scenario: Board notes
- **WHEN** the board's notes are being refreshed and it takes more than 400 milliseconds
- **THEN** the existing notes are dimmed in place and a placeholder note is not inserted among them

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion triggers a slow fetch
- **THEN** nothing animates and a pulsing dot marks the loading state
