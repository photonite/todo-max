# Spec Delta

## MODIFIED Requirements

### Requirement: Put a todo on a board
A person SHALL be able to place a todo on one personal board and, when they are a member, on a shared board. Moving a todo between a person's personal boards SHALL NOT change its placement on anyone else's personal boards or remove it from a shared board. A new todo SHALL be added to the board in view. A subtask SHALL be shown on its parent's board.

#### Scenario: Move by the menu
- **WHEN** Lena moves "Buy milk" to her personal board "Home"
- **THEN** it leaves her previous personal board and appears on "Home"

#### Scenario: Shared todo on different boards
- **WHEN** Lena and Ana share a todo and Lena moves it to her personal board "Home"
- **THEN** it is still on Ana's personal board as it was

#### Scenario: A todo shared with someone
- **WHEN** Ana shares a todo directly with Lena
- **THEN** it arrives on Lena's default personal board

#### Scenario: Keep a card on both boards
- **WHEN** Lena places a card from a shared board on her personal board
- **THEN** it remains on the shared board and appears on her personal board

#### Scenario: Move a card on a shared board
- **WHEN** Lena moves a card from one of her personal boards to another
- **THEN** its placement on the shared board and other members' personal boards is unchanged

### Requirement: Order and sort belong to the board
Each board SHALL have personal pins and custom order unless an owner or admin enables sharing, publishing their pins and custom order for all members to change. Disabling sharing SHALL restore each member's personal pins and order. Each member SHALL choose their own sort, including whether to view the shared custom order. Filters SHALL remain personal and SHALL apply as before.

#### Scenario: Different sorts
- **WHEN** Lena sorts her "Home" board by title and leaves "Focus" sorted by newest while shared ordering is off
- **THEN** each of her boards shows its own personal sort when she switches between them

#### Scenario: Members choose different sorts
- **WHEN** shared ordering is enabled and one member chooses title while another chooses My order
- **THEN** the first member sees title order and the second sees the shared custom order

#### Scenario: Restore personal order
- **WHEN** an admin disables shared ordering
- **THEN** each member's personal pins and custom order are active again, and their sort choice is unchanged

### Requirement: Boards are private
Personal boards, their names and personal card placements SHALL be visible only to their owner and SHALL NOT affect who a card is shared with. A named board that is shared SHALL be visible to its owner and current board members, and its common card collection SHALL grant board-derived card access to its members.

#### Scenario: Someone else's boards
- **WHEN** Ana looks at a todo she shares with Lena
- **THEN** nothing shows which personal board Lena has put it on

#### Scenario: A shared board
- **WHEN** Ana joins Lena's named shared board
- **THEN** Ana can see that board and its common card collection, but not Lena's personal boards or placements

## ADDED Requirements

### Requirement: Share named boards
The owner of a named board SHALL be able to invite members by email or create a reusable invite link. The Focus board SHALL remain private and SHALL NOT be shared. Only the owner and current members SHALL see a shared board and its membership.

#### Scenario: Share a private board with existing cards
- **WHEN** the owner first shares a named board that already contains cards
- **THEN** they are warned that members will gain access to those cards and their available content
- **AND** after confirmation, the existing cards become the shared board's common collection

#### Scenario: Cancel sharing a private board
- **WHEN** the owner declines the warning
- **THEN** the board and its existing cards remain private and no invitation is created

#### Scenario: Invite by email
- **WHEN** the owner invites a person to a named board by email
- **THEN** that person can accept the invitation and become a board member

#### Scenario: Reusable invite link
- **WHEN** the owner creates an active invite link for a named board
- **THEN** eligible people can use it to join until the owner or an admin turns it off

#### Scenario: Focus remains private
- **WHEN** the owner attempts to share the Focus board
- **THEN** no invitation or invite link is created

#### Scenario: Personal boards remain private
- **WHEN** a member views a shared board
- **THEN** they cannot see another member's personal boards or card placements on them

### Requirement: Manage shared board members and roles
The owner and admins SHALL invite and remove members and edit board settings. They SHALL promote a member or demote an admin, but SHALL NOT change the owner's role. Admins SHALL remove cards and delete the board. Any member SHALL add a new card. A card owner SHALL remove or delete their card; the owner or an admin SHALL remove any card without deleting it.

#### Scenario: Admin manages board
- **WHEN** an admin changes a board setting, manages membership or removes a card
- **THEN** the change is applied to the shared board

#### Scenario: Admin manages roles
- **WHEN** an admin promotes a member or demotes another admin
- **THEN** the other member's board role is updated and the owner remains the owner

#### Scenario: Member adds a new card
- **WHEN** a member creates a card while viewing the shared board
- **THEN** the new card is added to that shared board

#### Scenario: Add an existing accessible card
- **WHEN** a member adds an existing card they can access to the shared board
- **THEN** they are warned that all board members will gain access and the card is added only after confirmation

#### Scenario: Remove a card
- **WHEN** the board owner or an admin removes a card they do not own
- **THEN** it is removed from the shared board but is not deleted

#### Scenario: Delete another member's card
- **WHEN** a board member who does not own a card attempts to delete it
- **THEN** the card is not deleted

#### Scenario: Delete a card with subtasks
- **WHEN** a card owner deletes their card
- **THEN** its subtasks are also deleted, including subtasks owned by other people

### Requirement: Board access ends with board membership
Board-derived access to cards SHALL end when a person leaves or is removed from the board, unless they own a card or have direct todo-sharing access to it. Board membership SHALL NOT grant access to cards that are not on that board.

#### Scenario: Member leaves
- **WHEN** a member leaves a board and has neither ownership nor direct sharing access to one of its cards
- **THEN** they can no longer read or change that card through board-derived access

#### Scenario: Direct access remains
- **WHEN** a removed member independently owns a card or remains a direct member of it
- **THEN** their independent access to that card remains

### Requirement: Share card order
Each shared board SHALL have a shared-order option, off by default and controlled by the owner or an admin. When enabled, the enabler's current pins and manual order SHALL become shared, and any member SHALL be able to change them. Disabling the option SHALL restore each member's preserved personal pins and manual order. Sort choice and filters SHALL remain personal.

#### Scenario: Enable shared order
- **WHEN** an owner or admin enables shared ordering
- **THEN** their current pins and custom order become the shared board's initial ordering without changing members' sort choices

#### Scenario: Disable shared order
- **WHEN** an owner or admin disables shared ordering
- **THEN** each member's personal pins and custom order are active again, without changing their sort choice

### Requirement: Share card styling
Each shared board SHALL have a separate styling option, off by default and controlled by the owner or an admin. When enabled, the enabler's current frames and sizes SHALL become shared, and any member SHALL be able to change them. Disabling the option SHALL restore each member's preserved personal settings. Card color and paper SHALL remain shared as they are for todos.

#### Scenario: Enable shared styling
- **WHEN** an owner or admin enables shared styling
- **THEN** their current card frames and sizes become the shared board's initial styling

#### Scenario: Member changes shared styling
- **WHEN** a member changes a card's frame or size while shared styling is enabled
- **THEN** all members see the changed styling on the shared board

#### Scenario: Disable shared styling
- **WHEN** an owner or admin disables shared styling
- **THEN** each member's personal card frames and sizes are active again
