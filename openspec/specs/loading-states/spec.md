# loading-states Specification

## Purpose
Shows what a page will look like while its data is still loading, so waiting feels short and the page does not jump when the content arrives.

## Requirements

### Requirement: Board loading state
While a signed-in user's board is loading, the system SHALL show the page header with the app's title and dimmed placeholders for its controls, and placeholder sticky notes in the same grid as the real board.

#### Scenario: Slow connection
- **WHEN** a user opens the board and the data has not arrived yet
- **THEN** the title and placeholder notes are shown, not only a text message

#### Scenario: No jump
- **WHEN** the data arrives
- **THEN** the header stays where it was and the placeholder notes are replaced by the real ones in the same grid

### Requirement: Todo loading state
While a todo is loading, the system SHALL show its card at once, already wearing everything the screen the user came from knows about the todo, with inert controls except the way back, and placeholders for the rest.

#### Scenario: Opening a todo from the board
- **WHEN** a user opens a todo and its data has not arrived yet
- **THEN** its card appears with the color, paper, frame, title, description, due date, status, pin, start state, owner, people, assignees, subtasks and attachments the board already shows, the controls are dimmed and inert, and the back control already works

#### Scenario: Opening a subtask
- **WHEN** a user opens a subtask from its parent
- **THEN** the card shows the subtask's details and a way back to the parent named by its title

#### Scenario: Going up to the parent
- **WHEN** a user leaves a subtask for its parent
- **THEN** the parent's card comes back in from the side, instead of lifting as when a todo is opened

#### Scenario: Closing while it loads
- **WHEN** a user presses Escape while a subtask is still loading
- **THEN** it goes where the loaded note would go

#### Scenario: Data arrives
- **WHEN** the todo has loaded
- **THEN** what was already shown stays where it is and only the new parts, such as the people and the activity, appear

### Requirement: Invitation loading state
While an invitation page is loading, the system SHALL show a placeholder note in place of the invitation.

#### Scenario: Following a link
- **WHEN** someone opens an invitation link and the page is not ready
- **THEN** a placeholder note is shown

### Requirement: Placeholders look like paper
Placeholder notes SHALL be drawn as sticky notes in the app's colors, slightly tilted, in light and dark mode, with soft grey lines standing for text. They SHALL pulse slowly and MUST NOT animate when the user prefers reduced motion. They MUST NOT show any real content or any made-up content that reads as real.

#### Scenario: Dark mode
- **WHEN** a user in dark mode opens the board
- **THEN** the placeholders use the dark paper colors and the lines on them remain visible

#### Scenario: Reduced motion
- **WHEN** a user who prefers reduced motion opens the board
- **THEN** the placeholders do not animate

#### Scenario: On a phone
- **WHEN** the board loads on a 375 pixel wide screen
- **THEN** the placeholder notes are in two columns and the page does not scroll horizontally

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
While a fetch or background refresh started by the person's own action is in progress, existing board notes and activity content SHALL remain crisp at full opacity and interactive rather than dimming. In-flight card creations and updates SHALL be distinguished by a syncing cue on the affected card(s), while switching boards keeps its declarative surface crossfade and matching placeholders.

#### Scenario: Activity and comments
- **WHEN** a note's activity and comments are being refreshed and it takes more than 400 milliseconds
- **THEN** the loading note shows, and the existing activity rows remain crisp without dimming or trailing placeholder lines

#### Scenario: Board notes
- **WHEN** the board's notes are being refreshed after a save or action
- **THEN** the board notes remain crisp and interactive without dimming, and only cards with in-flight saves show a syncing cue

#### Scenario: Switching boards
- **WHEN** a person switches boards and the new board is slow to arrive
- **THEN** the surface crossfades declaratively (reverting if the switch times out or fails), the target board's title and editability appear in the header, shared boards keep their people tags above the placeholders to avoid layout shift, and placeholders match the target board's note colors and count

#### Scenario: Reduced motion
- **WHEN** a person who prefers reduced motion has a syncing card or a slow fetch
- **THEN** nothing animates and a static indicator marks the syncing or loading state
