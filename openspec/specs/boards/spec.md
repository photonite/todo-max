# boards Specification

## Purpose
A person's own boards: creating, naming, switching and deleting them, putting todos on them, and what is kept for each board, so work and other things can be kept apart without changing who a todo is shared with.

## Requirements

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

### Requirement: Manage boards
A person SHALL be able to add a board, rename it, give it a paper color, change the order of their boards and delete a board other than the default, and SHALL add a board from the panel of boards and not from the account menu. The default board SHALL be first. A name SHALL be 1 to 40 characters and unique among the person's boards without regard to case, a new board SHALL get a color the person's other boards do not have while one is left, and a person SHALL have at most 12 boards.

#### Scenario: Add a board
- **WHEN** Lena adds a board named "Home"
- **THEN** "Home" appears among her boards and she is taken to it

#### Scenario: The first extra board
- **WHEN** Lena has only the default board and opens the boards from the name in the header
- **THEN** she can add a board from there, and the account menu has no entry for it

#### Scenario: A repeated name
- **WHEN** Lena adds a board named "home" while she has one named "Home"
- **THEN** it is not added and she is told the name is taken

### Requirement: Switch boards from the name in the header
When a person has more than one board, each board SHALL be shown with its name, as a small cork board with a few of its open notes pinned on it, in the order the board shows them and without subtasks, on every screen size. They SHALL be out of sight until the open board's name is pressed, and pressing it again SHALL put them away; pointing at the name SHALL NOT bring them out. On a wide screen they SHALL come down under the name. On a phone they SHALL come out as a large card in the middle of the screen over a shadow that dims the page. On every screen they SHALL stay until a board is chosen, the name is pressed again, a press lands outside them or Escape is pressed, and a press outside them SHALL only put them away, without acting on what is behind them. The open board SHALL stand out. Choosing a board SHALL open it.

#### Scenario: Boards
- **WHEN** Lena has the boards "Focus", "Home" and "Work", is on "Home" and presses the name in the header
- **THEN** three small cork boards come down under the name, with the names under them, and the one for "Home" stands out

#### Scenario: Boards away
- **WHEN** the boards are out and Lena presses outside them, on a note
- **THEN** they go out of sight again, and the note does not open

#### Scenario: Pointing at the name
- **WHEN** Lena, on a wide screen, points at the name without pressing it
- **THEN** the name is lit and says that pressing it shows her boards, and the boards stay out of sight

#### Scenario: Many boards
- **WHEN** Lena has twelve boards, some with long names
- **THEN** every name is shown whole and the list scrolls

#### Scenario: Only one board
- **WHEN** Lena has only the default board
- **THEN** nothing is shown

#### Scenario: Previews on a phone
- **WHEN** Sam, on a phone, touches the board's name in the header
- **THEN** a large card opens in the middle of the screen, over a shadow that dims the page, with each board as a small cork board with its notes pinned on, two to a row, and the open one stands out

#### Scenario: Staying open on a phone
- **WHEN** Sam has the boards open on a phone and waits
- **THEN** they stay out until he chooses a board, touches outside them or presses Escape

### Requirement: The open board is named
The open board name SHALL always appear in the header. On phones it SHALL sit beside the logo and new-note pad, wrap to a second line when long, and truncate; it SHALL not be repeated at the bottom. On desktop its title SHALL allow up to 20rem before truncating. Pressing the name SHALL reveal boards, and the name SHALL end with a chevron that says so; with only the default board, the add-board tile SHALL be available. For a board the person can manage, a settings button beside the name SHALL open the board's panel on a wide screen; on a phone the panel SHALL be a row of the header's "more" menu.

#### Scenario: The name
- **WHEN** Lena is on "Work" and has more than one board
- **THEN** "Work" is shown in the header

#### Scenario: Only one board
- **WHEN** Lena has only the default board
- **THEN** "Focus" is shown in the header, and pressing it shows that board and a tile for adding another

#### Scenario: Adding the second board
- **WHEN** Lena, with only the default board, opens the boards from the name and presses the tile for adding a board
- **THEN** she can name the board and is taken to it

#### Scenario: The name on a phone
- **WHEN** Sam opens "Weekend trip away with the whole family" on a 375px phone
- **THEN** the header shows the logo button, the name with its first line level with the tools and a second line below it, cut with an ellipsis, and the tools, and the bottom of the screen has no tab for it and nothing over the footer

#### Scenario: Sort and pin choices on a phone
- **WHEN** Sam, on a phone, opens the "more" menu in the header and chooses Sort
- **THEN** the sort choices are shown in place of the menu, and the header has no sort button of its own

#### Scenario: Wider board title on desktop
- **WHEN** Lena opens a long board name on a desktop
- **THEN** the header title can use up to 20rem before truncating

#### Scenario: Board settings
- **WHEN** Lena, on a wide screen, presses the settings button beside the name of "Work"
- **THEN** the panel for "Work" opens, with its info and sharing

### Requirement: Flags can be reached without a pointer
The boards SHALL come out when the name in the header is pressed with Enter or Space, or when one of them has the keyboard focus, and Escape SHALL put them away. The number keys 1 to 9 SHALL open the first nine boards, except while typing in a field.

#### Scenario: Keyboard
- **WHEN** Lena tabs to the name and presses Enter
- **THEN** the boards are out, with the names on them, and Escape puts them away

#### Scenario: Number keys
- **WHEN** Lena presses 2 while not typing
- **THEN** her second board opens

### Requirement: Each board has an address
Each board SHALL have its own address, `/b/<id>`, and the default board SHALL be at the main address. Opening a board's address SHALL show that board, and the browser's back and forward buttons SHALL move between the boards visited. When an address names a board the person does not have, they SHALL be taken to the default board.

#### Scenario: Open a board by its address
- **WHEN** Lena opens the address of her "Home" board
- **THEN** she sees the todos on "Home"

#### Scenario: Back between boards
- **WHEN** Lena goes from "Focus" to "Home" and presses the browser's back button
- **THEN** she is on "Focus" again

#### Scenario: An unknown board
- **WHEN** an address names a board that is not hers
- **THEN** she is taken to the default board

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

### Requirement: Deleting a board keeps its todos
Deleting a board SHALL keep its todos and SHALL NOT delete any todo. A todo that was on no other board of the person SHALL move to the default board, and one that was on another board SHALL stay there. The person SHALL be asked to confirm.

#### Scenario: Delete a board
- **WHEN** Lena deletes "Home" and confirms
- **THEN** its todos that were on no other board appear on her default board, not in Unsorted, and "Home" is gone

#### Scenario: A card on two boards
- **WHEN** Lena deletes "Home" and a card on it is also on "Work"
- **THEN** the card stays on "Work" and is not added to her default board

### Requirement: Boards are private
Personal boards, their names and personal card placements SHALL be visible only to their owner and SHALL NOT affect who a card is shared with. A named board that is shared SHALL be visible to its owner and current board members, and its common card collection SHALL grant board-derived card access to its members.

#### Scenario: Someone else's boards
- **WHEN** Ana looks at a todo she shares with Lena
- **THEN** nothing shows which personal board Lena has put it on

#### Scenario: A shared board
- **WHEN** Ana joins Lena's named shared board
- **THEN** Ana can see that board and its common card collection, but not Lena's personal boards or placements

### Requirement: Links open the todo on the right board
A link to a todo, in an email or a notification, SHALL open the todo and, when the person goes back, return to the board it is on for them.

#### Scenario: Back from a linked todo
- **WHEN** Lena opens a todo from a notification and goes back
- **THEN** she returns to the page of the board that todo is on for her

### Requirement: A board has a surface
Each board SHALL have a surface, the backdrop behind its notes, chosen from dots, grid paper, ruled paper, linen, cork, wood, bamboo, felt, glass, styrofoam, baize, chalkboard and plain, drawn in files apart from the styles and fitting the color mode. A new board and every board that existed before SHALL have dots. A person SHALL be able to change a board's surface, including the default board's, from the board style popover, and the change SHALL show at once. The surface SHALL fill the page behind the notes and SHALL change with the board when boards are switched. The surface is a pattern, and its color SHALL be chosen apart from it among natural (the pattern's own color), white, amber, sage, teal, indigo, rose and slate; every board starts natural, and the color SHALL be kept per board, the default board's included, and shown in the panel and the preview.

#### Scenario: Choose a surface
- **WHEN** Lena opens the style popover for her board "Home" and chooses cork
- **THEN** the page behind the notes of "Home" becomes cork, and her other boards keep their own surfaces

#### Scenario: The default surface
- **WHEN** Lena adds a board
- **THEN** its surface is dots, the same as every board looked before surfaces

#### Scenario: The default board
- **WHEN** Lena chooses chalkboard for her default board
- **THEN** it is kept for that board, and the board she added keeps its own surface

#### Scenario: Switching boards
- **WHEN** Lena goes from "Focus", on dots, to "Home", on cork
- **THEN** the old surface and its notes fade into the new ones, and not at all when the device asks for reduced motion

### Requirement: Everything is readable on every surface
Notes, the header, the board name and the controls on the page SHALL stay readable on every surface, in light and in dark mode, with text meeting the same contrast as on the dots. A surface SHALL NOT change a note's color or paper.

#### Scenario: Dark mode
- **WHEN** Lena opens her chalkboard board in dark mode and then in light mode
- **THEN** the notes, the header text and the board name are legible in both, and the notes are the colors they are everywhere else

### Requirement: Boards can be reached by touch and in any language
On a tablet the boards SHALL come out when the open board's name is tapped and SHALL go away when a board is chosen or something else is tapped, and the tap SHALL NOT also press a note or a board beneath it. In a right-to-left language the boards SHALL open from the side the name is on, and the board menu SHALL read right to left.

#### Scenario: Tap on a tablet
- **WHEN** Lena taps the board name on a tablet and then taps an empty place on the page
- **THEN** the boards come out and then go away, and no note was opened by either tap

#### Scenario: Arabic
- **WHEN** Lena uses the app in Arabic and opens the boards
- **THEN** they come out under the name, aligned with it, and the names and the menu read right to left

### Requirement: Editing a board is easy to find
Every board in the panel SHALL show a pencil that opens that board's editor, always on a touch screen and when the board is hovered or focused otherwise, and the open board's name in the header SHALL have one too. Pressing a board SHALL open it and pressing its pencil SHALL edit it, so choosing and editing are different things.

#### Scenario: Edit a board that is not open
- **WHEN** Lena opens the boards while on "Focus", presses the pencil on "Home" and changes its name
- **THEN** the editor for "Home" opens over the page, the name shows on its preview as she types and is kept, and she is still on "Focus"

#### Scenario: On a phone
- **WHEN** Lena opens the strip on a phone
- **THEN** each flag has a pencil she can press, and the editor opens as a card that fits the screen

### Requirement: The editor is a card with a preview
Board editing and creation SHALL use framed board cards, not menus or sticky notes. Previews SHALL show the surface, paper color and name. Each card SHALL offer the name and one style control; non-default boards SHALL show delete last and apart. The style control SHALL open a compact note-panel-like popover for board color, surface pattern and tint. Choices SHALL update previews immediately; existing boards SHALL save immediately and Add Board on submission.

#### Scenario: Delete is apart
- **WHEN** Lena opens the editor for "Home"
- **THEN** delete is below the other choices and asks her to confirm before anything is removed

#### Scenario: The default board
- **WHEN** Lena opens the editor for the default board
- **THEN** she can change its name, color and surface, and there is no delete

#### Scenario: Style without renaming
- **WHEN** a person who can manage an existing board opens its editor without choosing to rename the board
- **THEN** its style control is available and opens the board style popover

#### Scenario: Style while adding a board
- **WHEN** a person creates a board and opens its style control
- **THEN** the same popover offers the board color, surface pattern and surface color

#### Scenario: Closing the style popover
- **WHEN** the style popover is open and a person presses Escape or clicks outside it
- **THEN** only the popover closes, leaving the board editor or Add Board form open

#### Scenario: Existing board choices are saved
- **WHEN** a person changes a style choice on an existing board
- **THEN** the preview updates and the choice is saved immediately

#### Scenario: New board choices are drafts
- **WHEN** a person changes a style choice while adding a board
- **THEN** the preview updates and the choice is included when the board is submitted

### Requirement: Board forms use heading name fields
The Add Board form SHALL place its name input in the heading row. Both board forms SHALL match the note title field's styling and include an emoji picker.

#### Scenario: Add a board name
- **WHEN** a person opens Add Board
- **THEN** the name input appears in the heading row with the style and close controls

### Requirement: Existing board names are edited in place
The existing-board heading SHALL display only the board name, without a "Board:" prefix. Selecting the edit action SHALL replace the displayed name with a focused input in the same position. Non-empty name changes SHALL save on Enter or blur, and the style control SHALL remain available while the input is active.

#### Scenario: Edit a board name in place
- **WHEN** a manager selects the edit pencil for a board
- **THEN** the name becomes a focused input in the heading, and its style control remains available

#### Scenario: Save an in-place name edit
- **WHEN** a manager presses Enter or leaves the name input after changing it to a non-empty value
- **THEN** the new name is saved

### Requirement: Board sheets align their close actions
The close button for an existing board editor and the Add Board form SHALL appear in the same heading row as that form's other actions.

#### Scenario: Close the board editor
- **WHEN** a manager opens an existing board editor
- **THEN** its close button aligns in the heading row with the name-edit and style controls

#### Scenario: Close Add Board
- **WHEN** a person opens Add Board
- **THEN** its close button aligns in the heading row with the style control

### Requirement: Boards are put in order by dragging
A person SHALL be able to change the order of their own boards by dragging one to a new place among the others in the panel, with a mouse, with a finger held on it for a moment, or with the keyboard. The default board SHALL stay first and SHALL NOT be moved, and no board SHALL be dropped before it. The new order SHALL be kept, SHALL be the order of the panel and of the number keys, and the boards SHALL NOT be moved by the buttons that used to say earlier and later, which are removed.

#### Scenario: Drag with a mouse
- **WHEN** Lena drags "Work" in front of "Home" in the panel
- **THEN** "Work" comes before "Home" in the panel and stays there after a reload

#### Scenario: Hold and drag on a phone
- **WHEN** Lena holds a flag for a moment and drags it along the strip to another place
- **THEN** the flag lifts and the others make room, the strip scrolls when she reaches its edge, and letting go puts it there

#### Scenario: A short touch
- **WHEN** Lena taps a flag, or swipes the strip without holding
- **THEN** a tap opens that board and a swipe scrolls the strip, and nothing is reordered

#### Scenario: The default board
- **WHEN** Lena tries to drag the default board, or to drop another board before it
- **THEN** it does not move and the default board is still first

#### Scenario: Keyboard
- **WHEN** Lena focuses a board in the panel and uses the keyboard to lift it and move it with the arrow keys
- **THEN** the board moves one place at a time, its new place is announced, and Enter keeps it and Escape puts it back

### Requirement: A note can be dragged onto a board
While a note is being dragged, the boards SHALL come out, and dropping the note on one SHALL put it on that board for that person, the same as moving it from its menu. A note dropped anywhere else SHALL be where the drag would have put it before.

#### Scenario: Drop on a board
- **WHEN** Lena drags "Buy milk" over the name, then onto the board "Home" in the panel, and drops it
- **THEN** "Buy milk" is on "Home" and no longer on the board she was on

### Requirement: The panel shows each board's surface
The small board shown for each board SHALL have that board's own surface behind its pinned notes, so the panel is the person's boards in miniature.

#### Scenario: Surfaces in the panel
- **WHEN** Lena has "Home" on cork and "Work" on chalkboard and opens the boards
- **THEN** the small board for "Home" has cork behind its notes and the one for "Work" has chalkboard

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

### Requirement: Respond to a board invitation
The system SHALL let an eligible signed-in recipient join or decline an email invitation to a board. Declining SHALL settle that invitation without granting membership. A visitor to a reusable board link SHALL be able to leave without joining and use the same active link later.

#### Scenario: Decline an email invitation
- **WHEN** the invited account declines an available board invitation
- **THEN** it does not join the board and cannot accept that invitation later

#### Scenario: Another account
- **WHEN** a signed-out visitor or a different account attempts to decline an email invitation
- **THEN** the invitation is unchanged

#### Scenario: Leave a reusable link for now
- **WHEN** an eligible visitor chooses not to join through an active board link
- **THEN** they do not join and they and other eligible visitors can still join through that link later

#### Scenario: Invitation no longer available
- **WHEN** a recipient attempts to respond to a revoked or settled invitation
- **THEN** no membership or invitation state is incorrectly changed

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
- **THEN** the card is added at once, and all board members gain access to it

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
The system SHALL show the people on a shared board above its cards, each as a tag with their photo. The owner SHALL come first and be marked as the owner, admins SHALL be marked as admins, and the viewer's own tag SHALL be shown and told apart from the others. An add-people tag SHALL open the sharing tab. On a phone the tags SHALL NOT be shown above the cards; instead the header's "more" menu SHALL have a People row, and the board name SHALL carry a shared mark.

#### Scenario: Told apart
- **WHEN** Ana, an admin, opens a shared board owned by Lena with Sam as a member
- **THEN** she sees Lena's tag first and marked as the owner, her own tag marked as an admin and told apart as hers, and Sam's tag

#### Scenario: Adding people
- **WHEN** a user presses the add-people tag
- **THEN** the sharing tab of the board's panel opens

#### Scenario: No tags on a phone
- **WHEN** Ana opens the shared board on a 375px phone
- **THEN** the first notes start right under the header with no people tags above them, and the board name carries a shared mark that is announced as shared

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

### Requirement: Board names can have emoji
A board's name SHALL be allowed to include emoji, drawn as they are on notes, and the form for naming or renaming a board SHALL have the emoji picker. The limit of 40 characters SHALL count each character as the database does, so an emoji is not counted as two.

#### Scenario: Naming with an emoji
- **WHEN** Lena names a new board "Camping 🏕️" using the emoji picker
- **THEN** the board is created and its name is shown with the emoji drawn, in the header and in the panel

#### Scenario: Forty emoji
- **WHEN** Sam names a board with 40 emoji
- **THEN** it is accepted, and a forty-first is not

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

### Requirement: The board's people in the "more" menu
On a phone, the "more" menu of a shared board SHALL have a People row, first in the menu, showing the photos of up to three people, owner first, and the number of people on the board. Choosing it SHALL close the menu and open the sharing tab of the board's panel. A board that is not shared SHALL have no People row.

#### Scenario: People row
- **WHEN** Ana, on a phone, opens "more" on a shared board with six people
- **THEN** the first row shows Lena's photo and two more, and the number 6

#### Scenario: Opening the people
- **WHEN** Ana chooses the People row
- **THEN** the menu closes and the sharing tab of the board's panel opens, listing everyone on the board with the owner and admins marked

#### Scenario: Personal board
- **WHEN** Sam opens "more" on a board that is not shared
- **THEN** the menu has no People row

### Requirement: The phone header keeps room for the name
On a phone the header row SHALL hold only the new-note pad, the board name, the search button, a "more" button and the account button. Board settings (for a board the person can manage), Select, Sort and Notifications SHALL be rows of the "more" menu, each a glyph with a label, and the menu SHALL be a sheet at the bottom of the screen. On a wide screen every tool SHALL stay in the header row.

#### Scenario: The row on a phone
- **WHEN** Sam opens a board on a 375px phone
- **THEN** the header row shows the new-note pad, the board name, search, "more" and his avatar, and no select, sort or notifications button

#### Scenario: The menu on a phone
- **WHEN** Sam presses "more" on his personal board
- **THEN** a sheet rises from the bottom with Board settings, Select notes, Sort with the board's current sort, and Notifications with his unread count

#### Scenario: Wide screen unchanged
- **WHEN** Lena opens a board on a desktop
- **THEN** search, select, sort, notifications and her account are all buttons in the header row, and there is no "more" button

### Requirement: The "more" menu shows unread notifications
On a phone the "more" button SHALL carry a mark while the person has unread notifications, and its accessible name SHALL include the unread count. The Notifications row SHALL show the count, and choosing it SHALL open the notification list. The search button SHALL keep its own filter mark.

#### Scenario: Unread mark
- **WHEN** Sam, on a phone, has two unread notifications
- **THEN** the "more" button carries a mark and is announced with the count, and the menu's Notifications row shows 2

#### Scenario: Opening the list from the menu
- **WHEN** Sam chooses Notifications in the "more" menu
- **THEN** the menu closes, the notification list opens and the unread count becomes zero

#### Scenario: No unread notifications
- **WHEN** Sam has no unread notifications
- **THEN** the "more" button carries no mark

### Requirement: The "more" menu closes like the other menus
The "more" menu SHALL close when a row's action starts, when the person touches outside it, presses Escape, or uses the phone's back button. While it is open the board name SHALL stay in view. When it closes, the keyboard focus SHALL return to the "more" button.

#### Scenario: Touch outside
- **WHEN** Sam opens "more" and touches the board behind it
- **THEN** the menu closes and nothing on the board is pressed

#### Scenario: Back button
- **WHEN** Sam opens "more" and presses the phone's back button
- **THEN** the menu closes and he stays on the board

#### Scenario: Keyboard
- **WHEN** a keyboard user opens "more", then presses Escape
- **THEN** the menu closes and the focus is back on the "more" button

### Requirement: Sort choices are named on a phone
On a phone the sort choices SHALL be a list in which each choice shows its drawing and its name, with the current choice marked. On a wide screen they SHALL stay a row of drawings, each named by its tooltip.

#### Scenario: Sorting on a phone
- **WHEN** Sam, on a phone, opens Sort from the "more" menu
- **THEN** he sees Newest first, Oldest first, Due date, Title and My order, each with its drawing, and Newest first is marked

#### Scenario: Sorting on a wide screen
- **WHEN** Lena presses the sort button on a desktop
- **THEN** the choices are a row of drawings under the button, each named when pointed at
