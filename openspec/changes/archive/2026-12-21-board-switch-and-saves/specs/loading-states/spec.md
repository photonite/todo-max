# Spec Delta

## MODIFIED Requirements

### Requirement: Loading feedback after the first load
When a person's own action makes the app fetch data (navigating or the refresh after a change), the system SHALL show a loading sticky note, separate from the saving note, once the fetch has taken more than 400 milliseconds, and SHALL remove it smoothly once the data has arrived or the fetch has failed (staying visible briefly when a borderline fetch ends right after it appears, so it does not flicker).

#### Scenario: Slow navigation
- **WHEN** a person opens a page and the server takes more than 400 milliseconds
- **THEN** a loading sticky note shows on the left until the page arrives

#### Scenario: Fast fetch
- **WHEN** the data arrives within 400 milliseconds
- **THEN** no indicator appears

#### Scenario: Borderline fetch
- **WHEN** the data arrives just after the loading note appears (between 400 and 900 milliseconds)
- **THEN** the loading note stays visible briefly before fading out instead of flashing for a frame

#### Scenario: Saving and loading together
- **WHEN** a save and a fetch are both in progress
- **THEN** the saving note keeps showing the number of pending saves and the loading note appears beside it, neither hiding the other

#### Scenario: Server actions
- **WHEN** a person's own action such as pinning, ticking a todo, moving a note, switching boards or opening a note is slower than 400 milliseconds
- **THEN** the loading note shows until it finishes, whether it is a navigation, a refresh or a server action

#### Scenario: Other people's changes
- **WHEN** the app refreshes because someone else changed something
- **THEN** no loading indicator appears

### Requirement: Content dims where data is arriving
While a fetch started by the person's own action is slow, the content that will be replaced SHALL stay in place, dimmed, so the page does not jump. Activity and comments SHALL show soft placeholder lines where new rows will appear; the board notes grid SHALL NOT show trailing placeholder lines.

#### Scenario: Activity and comments
- **WHEN** a note's activity and comments are being refreshed and it takes more than 400 milliseconds
- **THEN** the existing rows are dimmed and soft placeholder lines show where new ones will appear

#### Scenario: Board notes
- **WHEN** the board's notes are being refreshed and it takes more than 400 milliseconds
- **THEN** the existing notes are dimmed in place and neither a placeholder note nor trailing placeholder lines are shown

#### Scenario: Switching boards
- **WHEN** a person switches boards and the new board is slow to arrive
- **THEN** the surface crossfades declaratively (reverting if the switch times out or fails), the target board's title and editability appear in the header, shared boards keep their people tags above the placeholders to avoid layout shift, and placeholders match the target board's note colors and count

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion triggers a slow fetch
- **THEN** nothing animates and a pulsing dot marks the loading state
