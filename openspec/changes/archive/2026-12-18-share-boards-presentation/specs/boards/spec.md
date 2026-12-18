# Spec Delta

## ADDED Requirements

### Requirement: Board panel
The system SHALL show a board's details and settings in a panel opened from its name or its people. The panel SHALL have an info tab, which shows the owner, the number of people and cards and how many are done and can be edited only after the user chooses to edit, and a sharing tab for members, invitations and the invite link. Only the board's owner and admins SHALL be able to edit the board or manage its members.

#### Scenario: Reading before editing
- **WHEN** Lena opens the panel of her board
- **THEN** she sees its name, owner, people and card counts, and nothing is editable until she chooses to edit

#### Scenario: A member opens the panel
- **WHEN** Sam, a member who is not an admin, opens the panel of a shared board
- **THEN** he can read its details and leave the board, and he cannot edit the board or manage members

#### Scenario: Leaving next to Done
- **WHEN** Sam opens the sharing tab
- **THEN** the control to leave the board is on the same line as Done, and asks him to confirm before he leaves

### Requirement: People on a shared board
The system SHALL show the people on a shared board above its cards, each as a tag with their photo. The owner SHALL come first and be marked as the owner, admins SHALL be marked as admins, and the viewer's own tag SHALL be shown and told apart from the others. An add-people tag SHALL open the sharing tab.

#### Scenario: Told apart
- **WHEN** Ana, an admin, opens a shared board owned by Lena with Sam as a member
- **THEN** she sees Lena's tag first and marked as the owner, her own tag marked as an admin and told apart as hers, and Sam's tag

#### Scenario: Adding people
- **WHEN** a user presses the add-people tag
- **THEN** the sharing tab of the board's panel opens

### Requirement: The same cards for every member
The system SHALL show a card on a shared board the same way to every member, so that the cards' sizes and therefore their positions do not depend on who is viewing. The owner and the other people on a card SHALL be shown on it for everyone, including the viewer.

#### Scenario: Owner and member
- **WHEN** Lena, who owns a card, and Sam, who is a member of the board, each open the shared board
- **THEN** every card has the same height for both of them and the cards are in the same order

### Requirement: A board opens at its top
The system SHALL show a board from its top when the user switches to it from another board, and SHALL keep the user's place when they return to the same board, such as after closing a card.

#### Scenario: Switching to a long board
- **WHEN** Lena has scrolled down a long board and switches to another board
- **THEN** the other board is shown from its top

#### Scenario: Closing a card
- **WHEN** Lena opens a card from a board she has scrolled and closes it
- **THEN** the board is where she left it
