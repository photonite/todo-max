## ADDED Requirements

### Requirement: Link two cards
A person SHALL be able to link a card to another card, of any kind, on the same board or on a different one, if they can see both cards. A link SHALL be a plain relation between two cards with no direction, no blocking and no type shown. A card SHALL NOT be linked to itself, and two cards SHALL have at most one link between them, however it was made. The person who makes a link is not recorded as part of what others see.

#### Scenario: Link across boards
- **WHEN** Lena, who can see the todo "trip to Rome" on one board and the note "visa" on another, links them
- **THEN** each card lists the other as linked

#### Scenario: Same link twice
- **WHEN** Lena links "trip to Rome" to "visa", and Sam links "visa" to "trip to Rome"
- **THEN** there is one link between them, shown once on each card

#### Scenario: Itself
- **WHEN** a person tries to link a card to itself, through the UI or directly
- **THEN** no link is made

#### Scenario: A card they cannot see
- **WHEN** a person asks directly to link a card they can see to one they cannot
- **THEN** no link is made and nothing about the other card is revealed

### Requirement: Links are shown only to those who can see both cards
A card SHALL list its links, each with the linked card's title and kind, and selecting one SHALL open that card. A link SHALL be shown to a person only if they can see both of its cards. A person who can see only one end SHALL see nothing of the link: not its title, not that it exists, and not a count that includes it. When a person gains access to a card, the links between it and cards they can already see SHALL appear, and when they lose access they SHALL go.

#### Scenario: Seeing one end
- **WHEN** Sam can see "trip to Rome" but not "visa", and Lena has linked them
- **THEN** Sam sees no link on "trip to Rome", and no mention that one exists

#### Scenario: Gaining access
- **WHEN** Lena shares "visa" with Sam
- **THEN** Sam now sees "visa" listed as linked on "trip to Rome"

#### Scenario: Open a linked card
- **WHEN** Lena selects "visa" in the links of "trip to Rome"
- **THEN** "visa" opens

### Requirement: Remove a link
A person who can see both cards of a link SHALL be able to remove it from either card. Removing a link SHALL remove it for everyone, and SHALL NOT change either card.

#### Scenario: Remove from the other end
- **WHEN** Sam, who can see both cards, removes the link from "visa"
- **THEN** it is gone from "trip to Rome" too, for everyone

### Requirement: Links follow their cards
Deleting a card SHALL remove every link to and from it. Moving a card between boards, or changing who it is shared with, SHALL NOT remove its links, only change who sees them.

#### Scenario: Card deleted
- **WHEN** Lena deletes "visa"
- **THEN** "trip to Rome" no longer lists it, and no empty entry is left

### Requirement: Links on the card screen
The links of a card SHALL be shown on its screen as a list, with a control to add one and a control to remove each, as icons with a tooltip and an accessible name, in every language. Adding SHALL search the cards the person can see, by title, and SHALL NOT offer the card itself or a card already linked. A link that is being added or removed SHALL show it is saving, and a failure SHALL be shown on the links and leave them as they were.

#### Scenario: Searching to link
- **WHEN** Lena opens the add control on "trip to Rome" and types "vis"
- **THEN** she is offered the cards she can see whose title matches, except "trip to Rome" and ones already linked

#### Scenario: Failed
- **WHEN** adding a link fails
- **THEN** she is told, and the list is as it was
