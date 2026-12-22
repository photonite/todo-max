# Spec Delta

## MODIFIED Requirements

### Requirement: Everyone has a default board
Every person SHALL have a default board named "Focus". It SHALL be the board a person starts on, SHALL be renamable, SHALL NOT be deletable and SHALL NOT be shared. A todo SHALL be on the default board only when it has been placed there. A todo that has not been placed on any board, a shared board included, SHALL be in Unsorted.

#### Scenario: A person with existing todos
- **WHEN** a person opens the app after this change
- **THEN** every todo they own or are a direct member of is on their default board, in the order and sort they had

#### Scenario: A card made on a shared board
- **WHEN** Sam creates a card on the shared board "Trip" while he is a member
- **THEN** it appears on "Trip" for every member, and on no one's Focus or Unsorted

#### Scenario: A card made on Focus
- **WHEN** Lena creates a card while Focus is open
- **THEN** it is on her Focus and not in Unsorted

### Requirement: Put a todo on a board
A person SHALL be able to place a todo on their personal boards, the default board included, and, when they are a member, on a shared board. Placing a todo SHALL take it out of Unsorted. Changing a person's placement of a todo SHALL NOT change its placement on anyone else's personal boards or remove it from a shared board. A new todo SHALL be added to the board in view, or to the default board while Unsorted is in view. A subtask SHALL be shown on its parent's boards.

#### Scenario: Move by the menu
- **WHEN** Lena moves "Buy milk" from the board she is on to her personal board "Home"
- **THEN** it leaves that board and appears on "Home", and stays on her other boards

#### Scenario: Shared todo on different boards
- **WHEN** Lena and Ana share a todo and Lena moves it to her personal board "Home"
- **THEN** it is still on Ana's personal board as it was

#### Scenario: A todo shared with someone
- **WHEN** Ana shares a todo directly with Lena
- **THEN** it arrives in Lena's Unsorted until she places it on a board

#### Scenario: Keep a card on both boards
- **WHEN** Lena places a card from a shared board on her personal board
- **THEN** it remains on the shared board and appears on her personal board, and no longer in her Unsorted

#### Scenario: Put a card on Focus
- **WHEN** Lena places a card from Unsorted on her Focus board
- **THEN** it stays on Focus, also after she leaves the shared board it is on or the board is deleted

#### Scenario: Move a card on a shared board
- **WHEN** Lena moves a card from one of her personal boards to another
- **THEN** its placement on the shared board and other members' personal boards is unchanged

#### Scenario: Add a card to a shared board
- **WHEN** Lena adds a card from her Focus to the shared board "Trip"
- **THEN** it stays on her Focus and is also on "Trip"

### Requirement: Deleting a board keeps its todos
Deleting a board SHALL keep its todos and SHALL NOT delete any todo. A todo that was on no other board of the person SHALL move to the default board, and one that was on another board SHALL stay there. The person SHALL be asked to confirm.

#### Scenario: Delete a board
- **WHEN** Lena deletes "Home" and confirms
- **THEN** its todos that were on no other board appear on her default board, not in Unsorted, and "Home" is gone

#### Scenario: A card on two boards
- **WHEN** Lena deletes "Home" and a card on it is also on "Work"
- **THEN** the card stays on "Work" and is not added to her default board

## ADDED Requirements

### Requirement: A card can be on several boards
A person SHALL be able to put the same card on any number of their personal boards, the default board included. Taking it off one board SHALL leave it on the others, and taking it off its last board SHALL put it in Unsorted. A card SHALL keep one pin, one custom position, one frame and one size for that person on every board it is on.

#### Scenario: Put on two boards
- **WHEN** Lena puts "Buy milk" on "Home" while it is also on her Focus
- **THEN** it is on both boards

#### Scenario: Take off one board
- **WHEN** Lena takes "Buy milk" off "Home"
- **THEN** it is still on her Focus

#### Scenario: Take off the last board
- **WHEN** Lena takes "Buy milk" off its only board
- **THEN** it is in her Unsorted

#### Scenario: One pin across boards
- **WHEN** Lena pins "Buy milk" while it is on two boards
- **THEN** it is pinned on both

### Requirement: Unsorted holds cards not assigned a board
The system SHALL show each person an Unsorted view of every card they can see that is not assigned to a board, the default board and shared boards included. It SHALL be derived, not stored, and SHALL include cards shared with the person directly and cards whose placement is gone, and SHALL NOT include a card that is on a shared board the person belongs to.

#### Scenario: Cards that arrive
- **WHEN** Ana shares a card with Lena and Sam makes a card on a shared board Lena belongs to
- **THEN** Ana's card is in Lena's Unsorted, and Sam's card is only on the shared board

#### Scenario: Placing a card
- **WHEN** Lena places a card from her Unsorted on "Home"
- **THEN** it is on "Home" and no longer in her Unsorted

#### Scenario: Another person's placement
- **WHEN** Ana places a card on her own board
- **THEN** it stays in Lena's Unsorted until Lena places it

### Requirement: Unsorted is reached like a board but is not one
Unsorted SHALL be last in the panel of boards and SHALL be shown only while it has cards. It SHALL have the name "Unsorted" translated into the person's language, a fixed look, no editor, and no delete, and SHALL NOT count toward the limit of boards. It SHALL be at `/b/unsorted`, which SHALL take a person to the default board while it is empty, and the number keys SHALL open it when it is shown.

#### Scenario: It has cards
- **WHEN** Lena has cards that are not assigned a board
- **THEN** the panel shows Unsorted last, with no pencil or delete, and opening it shows those cards

#### Scenario: It is empty
- **WHEN** Lena has placed every card
- **THEN** the panel does not show Unsorted and `/b/unsorted` takes her to the default board

#### Scenario: At the limit
- **WHEN** Lena has 12 boards
- **THEN** Unsorted is still shown when it has cards

### Requirement: Leaving a board asks what to do with the person's cards
When a person with cards of their own on a shared board leaves it, the system SHALL ask what to do with those cards: leave them on the board, which SHALL be the default, take them off it and leave them with no board in Unsorted, move them to the default board, move them to one of their personal boards or a new one, or delete them. Cards of other people SHALL NOT be asked about. Leaving and the choice SHALL succeed or fail together.

#### Scenario: Leave and keep the cards on the board
- **WHEN** Sam leaves "Trip" with the default choice
- **THEN** his cards stay on "Trip" for the others and are in his Unsorted

#### Scenario: Leave the cards unsorted
- **WHEN** Sam leaves "Trip" and chooses to leave his cards unsorted
- **THEN** they are removed from "Trip", have no board, and are in his Unsorted

#### Scenario: Take the cards to Focus
- **WHEN** Sam leaves "Trip" and chooses to move his cards to Focus
- **THEN** they are placed on his Focus, are removed from "Trip", and the other members no longer see them, while anyone the card is directly shared with keeps it

#### Scenario: Take the cards to a new board
- **WHEN** Sam chooses to move his cards to a new board and names it "Plans"
- **THEN** "Plans" is created with the same rules as any new board and the cards are placed on it, and if he already has 12 boards only his existing boards are offered

#### Scenario: Delete the cards
- **WHEN** Sam chooses to delete his cards, and the dialog has shown how many there are and that their subtasks and comments are deleted with them
- **THEN** after he confirms again his cards are deleted, including subtasks owned by other people, and he leaves "Trip"

#### Scenario: No cards of his own
- **WHEN** Sam leaves "Trip" with no cards of his own on it
- **THEN** he is asked only to confirm leaving

#### Scenario: Leaving fails
- **WHEN** leaving or applying the choice fails
- **THEN** Sam is still a member of "Trip" and his cards are unchanged

### Requirement: Deleting a shared board asks what to do with the deleter's cards
When the owner or an admin deletes a shared board on which they have cards of their own, the system SHALL ask what to do with those cards: move them to Unsorted, which SHALL be the default, move them to the default board, move them to one of their personal boards or a new one, or delete them. Cards of other people SHALL NOT be deleted by it, and members who cannot reach a card otherwise SHALL lose it.

#### Scenario: Delete and keep the cards unsorted
- **WHEN** Lena deletes "Trip" with the default choice
- **THEN** "Trip" is deleted and her cards are in her Unsorted

#### Scenario: Delete and take the cards to Focus or a board
- **WHEN** Lena deletes "Trip" and chooses Focus, or her board "Home"
- **THEN** her cards are placed there

#### Scenario: Delete the cards with the board
- **WHEN** Lena chooses to delete her cards, has seen the count and the warning about subtasks and comments, and confirms again
- **THEN** her cards and their subtasks are deleted with "Trip"

#### Scenario: An admin deletes the board
- **WHEN** an admin who is not the owner deletes "Trip" and chooses to delete their own cards
- **THEN** only the admin's cards are deleted, and the owner's and other members' cards are in their owners' Unsorted

#### Scenario: Deleting fails
- **WHEN** deleting the board or applying the choice fails
- **THEN** "Trip" and every card are unchanged
