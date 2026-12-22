# Spec Delta

## MODIFIED Requirements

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
