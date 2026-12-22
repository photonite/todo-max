# todos Specification

## Purpose

Lets a signed-in user keep their own todos and track whether each one is open or done, privately to that user.

## Requirements

### Requirement: Create a todo
The system SHALL let a signed-in user create a todo with a required title of 1 to 200 characters after trimming whitespace. A new todo is owned by its creator, has the status `open` and is not pinned.

#### Scenario: Valid title
- **WHEN** a user submits the title "book the flights"
- **THEN** an `open` todo with that title appears in their list

#### Scenario: Empty title
- **WHEN** a user submits a title that is empty or only whitespace
- **THEN** no todo is created and a validation message is shown

#### Scenario: Title too long
- **WHEN** a user submits a title longer than 200 characters
- **THEN** no todo is created and a validation message is shown

### Requirement: Optional description
The system SHALL let the owner give a todo an optional plain-text description of up to 2000 characters, when creating or editing it, and SHALL let the owner clear it. An accepted recipient of the todo can edit or clear it under the same validation.

#### Scenario: Title only
- **WHEN** a user creates a todo without a description
- **THEN** the todo is created with no description

#### Scenario: With a description
- **WHEN** a user saves a todo with the description "Window seat, one checked bag"
- **THEN** that description is shown as plain text and persists after reload

#### Scenario: Description too long
- **WHEN** a user submits a description longer than 2000 characters
- **THEN** nothing is saved and a validation message is shown

#### Scenario: Clearing the description
- **WHEN** the owner removes the description from a todo and saves
- **THEN** the todo has no description

### Requirement: Optional due date
The system SHALL let anyone on a todo give it an optional due date, as a calendar day with no time, when creating or editing it, and SHALL let them clear it. Dates in the past are valid.

#### Scenario: With a due date
- **WHEN** a user saves a todo with the due date December 20
- **THEN** the list shows December 20 for that todo, regardless of the viewer's timezone

#### Scenario: Without a due date
- **WHEN** a user creates a todo without a due date
- **THEN** the todo is created and no date is shown for it

#### Scenario: Past due date
- **WHEN** the owner saves a due date earlier than today
- **THEN** the date is accepted

#### Scenario: Invalid due date
- **WHEN** a user submits a value that is not a valid calendar date
- **THEN** nothing is saved and a validation message is shown

#### Scenario: Clearing the due date
- **WHEN** the owner removes the due date from a todo and saves
- **THEN** the todo has no due date

### Requirement: Pin and unpin a todo
The system SHALL let a user pin and unpin any number of the todos they can access. A pin belongs to the user who made it and MUST NOT affect any other user's list. A pin lasts until that user unpins the todo or the todo is deleted.

#### Scenario: Pin
- **WHEN** a user pins a todo
- **THEN** it is shown as pinned and remains pinned after reload

#### Scenario: Unpin
- **WHEN** a user unpins a pinned todo
- **THEN** it returns to its place among the unpinned todos

#### Scenario: Completing a pinned todo
- **WHEN** a user marks a pinned todo as done
- **THEN** it stays pinned

#### Scenario: Deleting a pinned todo
- **WHEN** a pinned todo is deleted
- **THEN** its pins are removed with it

#### Scenario: Pinning an inaccessible todo
- **WHEN** user B tries to pin a todo owned by user A that B cannot access
- **THEN** no pin is created

#### Scenario: Another user's pins
- **WHEN** user B tries to read, create or remove a pin belonging to user A
- **THEN** no pin data is returned or changed

### Requirement: List own todos
The system SHALL show a signed-in user the todos they own and the todos shared with them that they accepted. They are shown as a board of sticky notes. Done todos are hidden unless the done filter is on. The todos the user pinned come first and the rest after, each newest first. A due date does not affect the order.
#### Scenario: Pinned and unpinned todos
- **WHEN** a user has pinned an older todo that is not done and opens their list
- **THEN** that todo appears above newer unpinned todos

#### Scenario: User has todos
- **WHEN** a user with several todos that are not done opens their list
- **THEN** all of them are shown, newest first, one note each with its title, any due date, and the owner's photo if it is someone else

#### Scenario: User has no todos
- **WHEN** a user with no todos opens their list
- **THEN** an empty state invites them to create one

#### Scenario: Accepted todo
- **WHEN** a user has accepted a todo shared by someone else
- **THEN** it appears in their list with the owner's photo left of the title, and the owner's name available to assistive technology

#### Scenario: Shared-out todo
- **WHEN** one or more people have joined a todo the user owns
- **THEN** it appears in the owner's list with the members' photos, abbreviated to a count when there are more than three

#### Scenario: Done todos
- **WHEN** a user with three done todos opens their list
- **THEN** those todos are not shown until the user selects the done filter

#### Scenario: Pinned and done
- **WHEN** a pinned todo is marked done
- **THEN** it leaves the board, and with the done filter on it is above the unpinned done todos

#### Scenario: Completing and reopening from the list
- **WHEN** a user uses a note's completion control
- **THEN** the todo is marked done or reopened without its screen opening

### Requirement: Edit a todo
The system SHALL let the owner change a todo's title, subject to the same validation as creation.

#### Scenario: Owner renames a todo
- **WHEN** the owner saves a new valid title
- **THEN** the new title is shown and persists after reload

#### Scenario: Invalid new title
- **WHEN** the owner saves an empty or too long title
- **THEN** the previous title is kept and a validation message is shown

### Requirement: Complete and reopen a todo
The system SHALL let the owner move a todo between the statuses `open` and `done` while it has no recipient. Status changes for a todo with a recipient follow the `todo-sharing` capability.

#### Scenario: Mark as done
- **WHEN** the owner marks an `open` todo as done
- **THEN** its status becomes `done` and persists after reload

#### Scenario: Slow refresh after completion
- **WHEN** the user ticks a todo done and the board refresh takes longer than the save request
- **THEN** the todo stays checked and faded until the refreshed board commits (or immediately reverts if the save fails or Undo is clicked)

#### Scenario: Reopen
- **WHEN** the owner reopens a `done` todo that has no recipient
- **THEN** its checkbox unchecks immediately, stays unchecked until the refreshed board or note commits (reverting if the save fails), and its status becomes `open`

#### Scenario: Rapid toggle without server churn
- **WHEN** a user checks and immediately unchecks a todo (or unchecks and re-checks a done todo) within the short debounce window
- **THEN** the checkbox updates immediately on every click and no network request or activity entry is created

### Requirement: Delete a todo
The system SHALL let the owner permanently delete a todo after confirming the action.

#### Scenario: Confirmed deletion
- **WHEN** the owner chooses delete and confirms
- **THEN** the todo is removed from their list and does not return after reload

#### Scenario: Cancelled deletion
- **WHEN** the owner chooses delete and cancels the confirmation
- **THEN** the todo is unchanged

### Requirement: Todos are private to their owner
The system MUST NOT let a user read, change, or delete a todo owned by another user, except as granted by an accepted share, as granted on a subtask by access to its parent under the `subtasks` capability, or shown by a link preview under the `todo-sharing` capability. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Reading another user's todo
- **WHEN** user B requests a todo owned by user A, not shared with B, by its identifier
- **THEN** none of the todo's data is returned

#### Scenario: Changing another user's todo
- **WHEN** user B sends an update or delete for a todo owned by user A and not shared with B
- **THEN** the todo is unchanged

### Requirement: Todo screen
The system SHALL give each todo a screen at its own URL, showing its title with the completion control, its description, due date, people and activity. Its status SHALL be available to assistive technology and is otherwise conveyed by the completion control and the activity. The actions on a todo other than completing and reopening SHALL be offered on this screen, limited to what the viewer's role allows. The title, description and due date are edited on the screen itself, in place.

#### Scenario: Open from the list
- **WHEN** a user selects a todo's row outside its completion control
- **THEN** that todo's screen opens and the address changes to that todo's URL

#### Scenario: Reload or bookmark
- **WHEN** a user involved in a todo loads its URL directly
- **THEN** that todo's screen is shown

#### Scenario: Owner actions
- **WHEN** the owner opens a todo's screen
- **THEN** they are offered pin or unpin, share, color and paper, and delete, and can edit its title, description and due date in place

#### Scenario: Member actions
- **WHEN** a member opens a todo's screen
- **THEN** they are offered pin or unpin, leave, and Start while the status is `accepted`, and can edit its title, description and due date in place, and are not offered delete, inviting, or color and paper

#### Scenario: After deleting or leaving
- **WHEN** a user confirms deleting or leaving from a todo's screen
- **THEN** they are returned to their list

### Requirement: Unavailable todo
The system SHALL show the same "not available" screen, with a way back to the list, for a todo URL that the signed-in viewer cannot read, whether the todo was deleted, never existed or does not involve them.

#### Scenario: Deleted todo
- **WHEN** a user opens the URL of a todo that has been deleted
- **THEN** they see the "not available" screen

#### Scenario: Someone else's todo
- **WHEN** a user opens the URL of a todo they are not involved in
- **THEN** they see the same screen as for a deleted todo, with none of the todo's data

#### Scenario: Malformed URL
- **WHEN** a user opens a todo URL whose identifier is not valid
- **THEN** they see the same screen

### Requirement: Overdue todos
The system SHALL mark a due date as overdue when it is earlier than the viewer's current calendar day and the todo is not done. The marking MUST NOT rely on color alone.

#### Scenario: Past date
- **WHEN** a todo that is not done has a due date of yesterday
- **THEN** its row and its screen show the date marked as overdue

#### Scenario: Due today
- **WHEN** a todo's due date is the viewer's current day
- **THEN** it is not marked as overdue

#### Scenario: Done
- **WHEN** a todo with a past due date is done
- **THEN** it is not marked as overdue

### Requirement: Small screens
Every signed-in screen SHALL be usable on a viewport 375 CSS pixels wide, without horizontal scrolling. Controls for completing, creating and navigating SHALL be at least 44 by 44 CSS pixels. Compact controls, such as color and paper swatches and the buttons inside forms, MAY be smaller but MUST be at least 24 by 24.

#### Scenario: List on a phone
- **WHEN** a user opens their list at 375 pixels wide
- **THEN** the page does not scroll horizontally, and each note's completion control and the add button are at least 44 by 44 pixels

#### Scenario: Todo on a phone
- **WHEN** a user opens a todo at 375 pixels wide
- **THEN** its screen covers the list and shows a control that returns to it

#### Scenario: Returning to a long list
- **WHEN** a user scrolls down their list, opens a todo and goes back
- **THEN** the list is at the same scroll position

#### Scenario: Board on a phone
- **WHEN** a user with several todos opens their board at 375 pixels wide
- **THEN** the notes are laid out in two columns

#### Scenario: Compact controls on a phone
- **WHEN** the owner opens the style control on a todo at 375 pixels wide
- **THEN** all color, paper and frame choices fit on the screen without horizontal scrolling, each at least 24 by 24 pixels

### Requirement: Wide screens
On a wide viewport, the system SHALL show an open todo as its note lifted over the dimmed board, centered, and SHALL return to the board when the note is dismissed.

#### Scenario: Desktop
- **WHEN** a user opens a todo on a desktop-width viewport
- **THEN** its note appears centered over the dimmed board, at that todo's URL

#### Scenario: Switching todos
- **WHEN** a user dismisses an open note and selects another
- **THEN** the other todo's note opens

#### Scenario: Dismissing
- **WHEN** a note is open and the user presses Escape, activates its close control or clicks the dimmed board
- **THEN** the note closes and the address returns to the list

### Requirement: Note color and paper
Every todo SHALL have a color, one of yellow, pink, blue, green, orange or lilac, and a paper, one of plain, kraft, crumpled, vertical stripes, horizontal stripes, checks, polka dots, diagonal stripes, waves, confetti, grain, starry, hearts, linen, leaves or clouds. Its owner chooses both when creating it and can change either from the style control on the todo's screen, without entering edit mode. Everyone involved sees the same.

#### Scenario: Created without choosing
- **WHEN** a user creates a todo without touching the pickers
- **THEN** it is created on plain paper in the randomly chosen color the form was showing

#### Scenario: Choosing while creating
- **WHEN** a user selects pink and horizontal stripes in the new-todo form
- **THEN** the form previews a pink striped note, and the created todo is pink with horizontal stripes

#### Scenario: A new paper
- **WHEN** a user selects kraft in the new-todo form
- **THEN** the form previews a note on kraft paper, and the created todo is on kraft paper for everyone involved

#### Scenario: Changing later
- **WHEN** the owner selects blue on a todo's screen
- **THEN** the note is blue for the owner and for every member, without a reload

#### Scenario: Invalid value
- **WHEN** a request sets a color or paper outside the allowed values
- **THEN** nothing is saved

#### Scenario: Existing todos
- **WHEN** a user opens a todo created before notes had colors
- **THEN** it has one of the six colors and plain paper

### Requirement: Board presentation
Each note SHALL keep the same slight tilt across reloads and live updates, and a pinned note SHALL show a pushpin. Color and paper MUST NOT be the only way any state is conveyed.

#### Scenario: Live update
- **WHEN** another person's change refreshes the board
- **THEN** no existing note changes its tilt

#### Scenario: Pinned
- **WHEN** a user pins a todo
- **THEN** its note shows a pushpin that is also announced to assistive technology

#### Scenario: State without color
- **WHEN** a todo is overdue or done
- **THEN** its note says "Overdue" or shows the title crossed out, whatever its color

### Requirement: Undo a completion
After a user marks a todo done, the system SHALL offer Undo for a few seconds. Undo SHALL return the todo to the status it had immediately before, including `in_progress`, and MUST be accepted only from the person who completed it, shortly after, and only while nothing else has changed its status.

#### Scenario: Mis-tap on work in progress
- **WHEN** a member marks an `in_progress` todo done and selects Undo
- **THEN** the todo is `in_progress` again

#### Scenario: Someone else
- **WHEN** a different person requests an undo of that completion
- **THEN** the todo stays `done`

#### Scenario: Too late
- **WHEN** an undo is requested more than 30 seconds after the completion
- **THEN** the todo stays `done`

#### Scenario: Changed in between
- **WHEN** someone reopens the todo before the completer selects Undo
- **THEN** the undo changes nothing

#### Scenario: Visible feedback
- **WHEN** a user marks a note done on the board
- **THEN** the note is shown crossed out and Undo appears immediately before the save is confirmed; selecting Undo cancels an unsent save, queues an undo if the save is in flight, or undoes a confirmed save

### Requirement: Due date picker
The system SHALL let anyone on a todo choose a due date from a calendar that opens as a popup, with shortcuts for today, tomorrow and next week, and clear it from the same popup.

#### Scenario: Pick a day
- **WHEN** the owner opens the picker and selects a day
- **THEN** the popup closes and that day is shown as the due date to be saved

#### Scenario: Shortcut
- **WHEN** the owner selects "Tomorrow"
- **THEN** the due date to be saved is the day after their current calendar day

#### Scenario: Clear
- **WHEN** the owner opens the picker for a todo with a due date and selects "Clear"
- **THEN** the todo will be saved with no due date

#### Scenario: Wide screen
- **WHEN** the picker is opened on a desktop-width viewport
- **THEN** it appears next to the due date, within the viewport

#### Scenario: Phone
- **WHEN** the picker is opened on a phone-width viewport
- **THEN** it appears as a sheet from the bottom of the screen

### Requirement: Description author
The system SHALL show a todo's description with the photo of the person who last edited it, or of the owner if it has never been edited, named on hover and to assistive technology.

#### Scenario: Description edited by a member
- **WHEN** Sam was the last to edit a todo's description and Lena opens its screen
- **THEN** Sam's photo is shown to the left of the description, named "Last edited by Sam"

#### Scenario: Description never edited
- **WHEN** a participant opens a todo whose description is as the owner first wrote it
- **THEN** the owner's photo is shown to the left of the description

### Requirement: Due date display
The system SHALL show a due date with an icon. On a note it SHALL be the icon and the date alone, on one line with the completion control and aligned to the right, with a warning icon in place of the calendar when overdue and the words "Due" or "Overdue" available to assistive technology. On the todo's screen it SHALL be on the same line as the people's photos, vertically aligned with them.

#### Scenario: On the board
- **WHEN** a todo has a due date
- **THEN** its note shows a calendar icon and the date at the right of the completion control's row, on the same line, however narrow the note is

#### Scenario: Overdue on the board
- **WHEN** a todo that is not done has a due date in the past
- **THEN** its note shows a warning icon with the date, and a screen reader announces that it is overdue

#### Scenario: On the todo screen
- **WHEN** a participant opens a todo with a due date
- **THEN** the date is shown with a calendar icon, level with the people's photos

### Requirement: People on a board note
A note owned by someone other than the viewer SHALL show the owner's photo. A note the viewer owns SHALL NOT show the viewer's photo. The photos of the other members, apart from the viewer, SHALL be shown on the note. Who a todo is from or shared with SHALL remain available as text to assistive technology.

#### Scenario: Own todo
- **WHEN** a user sees one of their own todos on the board
- **THEN** their own photo is not on the note

#### Scenario: Accepted todo
- **WHEN** a user sees a todo they accepted from Lena
- **THEN** Lena's photo is on the note, and no "From Lena" text is printed

### Requirement: Icons for status and sharing state
A note SHALL NOT print its status or sharing state as text. It SHALL show `accepted` as 🤝, `in_progress` as ✍️, waiting for someone to join as ⏳ and a declined invite as 🚫, each with its meaning as a tooltip and as text for assistive technology.

#### Scenario: Status icon
- **WHEN** a member has started a todo
- **THEN** its note shows ✍️, with "In progress" as the tooltip, and no status text

#### Scenario: Waiting for someone
- **WHEN** the owner has invited someone to a todo and nobody has joined yet
- **THEN** its note shows ⏳, with "Waiting for someone to join" as the tooltip

#### Scenario: Accepted and not started
- **WHEN** someone has joined a todo and nobody has started it
- **THEN** its note shows 🤝, with "Accepted" as the tooltip

### Requirement: Closing a todo
Closing a todo's screen with its back control, Escape or a click outside the note SHALL put away every form open in it. If closing would discard something the user has entered and not saved, the system SHALL ask first, offering to keep editing or to discard. If an operation is pending, leaving SHALL follow the confirmation, continued status, and recovery requirements of `form-operations`; leaving does not cancel the submitted operation. Leaving with the browser's back button SHALL NOT discard unsaved input. The note SHALL animate out, unless the user has asked for reduced motion.

#### Scenario: Nothing entered
- **WHEN** a user opens the edit form, changes nothing and closes the todo
- **THEN** the todo closes without asking, and the form is closed when they open it again

#### Scenario: Unsaved changes
- **WHEN** a user has typed part of a comment, changed the description or typed an invite address, and closes the todo
- **THEN** they are asked whether to keep editing or discard

#### Scenario: Keep editing
- **WHEN** the user chooses to keep editing
- **THEN** the todo stays open with what they entered

#### Scenario: Discard
- **WHEN** the user chooses to discard an unsubmitted draft and no operation is pending
- **THEN** the todo closes, nothing is saved, and the forms are closed and empty when they open it again

#### Scenario: Browser back
- **WHEN** a user with a half-written comment leaves with the browser's back button and returns to the todo
- **THEN** the comment is still there

#### Scenario: Leave during a submitted save
- **WHEN** a user closes a todo while a submitted edit is still saving and there are no unsaved changes
- **THEN** the todo closes without asking, the save continues, its status remains visible, and the draft can be recovered if it fails

### Requirement: Subtasks in the list
The system SHALL leave a subtask out of the user's list when the user can see its parent and has not pinned the subtask.

#### Scenario: Not pinned
- **WHEN** a user opens their list and is on a todo that has subtasks
- **THEN** the todo has a note and its subtasks do not

#### Scenario: Pinned
- **WHEN** the user has pinned one of those subtasks
- **THEN** that subtask also has a note, among their pinned todos

### Requirement: Compact notes
A note's completion control SHALL be beside the start of its title, and a note SHALL be no taller than its content needs, above a small minimum.

#### Scenario: A short todo
- **WHEN** a todo has a two-word title and nothing else
- **THEN** its note shows the checkbox and the title on the same line, with no empty row below them

### Requirement: Writing a new todo on its note
The draft for a new card SHALL be drawn as the sticky note it will become, in the color and paper currently chosen. The note's look SHALL be chosen in the look panel, opened from one icon button in the top row of the draft or of the saved card.

#### Scenario: Choosing a look while writing
- **WHEN** a user picks pink and lined while writing a new todo
- **THEN** the note they are writing on becomes pink lined paper
- **AND** the saved todo has that color and paper

### Requirement: Look panel
A note's color, paper, size and frame SHALL be chosen in one white panel, the same for a new note and for an existing one: colors and sizes on one row, then papers, then every frame on the same grid as the papers. It SHALL rise from the bottom of the screen on a phone. Closing it by tapping outside or by Escape SHALL leave the form open. Only the owner SHALL see colors and papers on an existing note.

#### Scenario: One icon on both
- **WHEN** a user writes a new note or opens an existing one
- **THEN** the look button is a small sticky note showing the chosen color, paper, size and frame, with a brush overlapping its corner
- **AND** it sits to the right of the todo/note icon, set apart by a divider

#### Scenario: Closing the panel
- **WHEN** the look panel is open on a new-note form and the user taps outside it or presses Escape
- **THEN** only the panel closes and the form stays open

#### Scenario: Close button clear of a frame
- **WHEN** a corner frame such as a ribbon is chosen on a new note
- **THEN** the close button stays in line with the top row of buttons and is not covered by the frame

### Requirement: Style menu
The style control SHALL show its choices in labeled groups for color, paper, size and frame, with the same kind of mark for the current choice in every group, and each choice SHALL keep an accessible name. The size choices SHALL show a small, a normal and a large note. In dark mode the menu SHALL use a dark surface.

#### Scenario: Reading it
- **WHEN** a user opens the style control
- **THEN** each group has a label, and the current color, paper, size and frame are each marked the same way

#### Scenario: Dark mode
- **WHEN** a user in dark mode opens the style control
- **THEN** the menu is dark and no brighter than the notes around it

#### Scenario: On a phone
- **WHEN** the style control is open on a 375 pixel wide screen
- **THEN** every choice can be reached without scrolling sideways and is at least 24 by 24 pixels

### Requirement: Titles stay readable in narrow notes
A note's title SHALL keep its normal size when every word in it fits. When its longest word does not fit, the font SHALL shrink just enough for that word to fit, down to a floor of 14 pixels. Only a word that does not fit even at the floor SHALL be broken in the middle. This SHALL apply on the board, in the open note and in search results, and SHALL follow width changes.

#### Scenario: A title that fits
- **WHEN** Lena's note "Pack the tent" is shown at a width where every word fits
- **THEN** its title is shown at the normal size

#### Scenario: A word that does not fit at the normal size
- **WHEN** Sam opens the board on a 375px phone, where a note's title is about 104px wide, and a title has the word "Improvement"
- **THEN** the font is made smaller until "Improvement" fits on a line, and no word is broken

#### Scenario: A word that does not fit at the floor
- **WHEN** Marta's note is titled with a 70 character address that is wider than the note even at 14 pixels
- **THEN** the title stays at 14 pixels, the address is broken in the middle and stays inside the note

#### Scenario: The width changes
- **WHEN** the phone is turned so the notes are wider
- **THEN** titles that were shrunk go back to the normal size where their words now fit

#### Scenario: Another script
- **WHEN** a title is written in Arabic
- **THEN** it is fitted in the same way and keeps its direction

### Requirement: Instant style changes
Choosing a color, paper, size or frame on an open note SHALL show on the note at once, before the save finishes, and SHALL NOT disable the look panel or the other controls of the note while it saves. Saves SHALL be applied in the order chosen for each setting of a note, so the last choice made is the one kept.

#### Scenario: Choosing quickly
- **WHEN** a user taps pink, then blue, then green in quick succession
- **THEN** the note shows each choice as it is tapped, no control is disabled, and the saved color is green

#### Scenario: A save fails
- **WHEN** a style save is rejected or cannot be completed
- **THEN** the note goes back to its previous look and a message says the change was not saved

#### Scenario: Saving in progress
- **WHEN** a style save is pending
- **THEN** a small mark on the look button shows that it is saving, and the look panel stays usable

### Requirement: Delete from the board
The owner SHALL be able to delete a todo from its tile on the board after confirming in place, and SHALL be able to undo it for a few seconds. The deletion MUST only be carried out when the undo window ends or the person leaves, and a todo that is not theirs MUST offer Leave instead of Delete.

#### Scenario: Confirmed
- **WHEN** Lena presses delete on "old receipts" and confirms on the tile
- **THEN** the note disappears from the board at once and a Deleted toast with Undo appears

#### Scenario: Undo
- **WHEN** Lena selects Undo before the toast ends
- **THEN** the note returns to the board unchanged, with its comments, subtasks and attachments

#### Scenario: The toast ends
- **WHEN** the undo window ends without Undo
- **THEN** the note is permanently deleted and does not return after reload

#### Scenario: Leaving the page
- **WHEN** Lena closes the tab during the undo window
- **THEN** the deletion is still carried out

#### Scenario: Cancelled
- **WHEN** Lena opens the confirmation and cancels
- **THEN** the note is unchanged

#### Scenario: Not the owner
- **WHEN** Sam is a member of a note owned by Ana
- **THEN** the tile offers Leave instead of Delete

#### Scenario: Other people
- **WHEN** Lena deletes a shared note
- **THEN** other people on the board see it vanish when the deletion is carried out, not during the undo window

#### Scenario: By keyboard and touch
- **WHEN** a person uses the keyboard or touch
- **THEN** delete, confirm, cancel and undo can all be reached and used

### Requirement: Create from the list as a draft
The system SHALL offer creating a card through a control drawn as a pad of sticky notes in the list's header, which stays in view as the list scrolls. It SHALL offer a todo and a note. Choosing one SHALL open a draft of that card, written on the sticky note it will become, in the pad's top sheet color, with the title focused. The draft creates the card when it is submitted with Enter in the title or by its submit control; the card then opens at once on its own screen, drawn from what was written and with bars only for the parts still loading, where it can be shared, given attachments and given subtasks as soon as it is saved. Nothing is saved before that.

#### Scenario: Successful creation
- **WHEN** a user types a valid title in a draft and presses Enter
- **THEN** the card's own screen opens at once with what they wrote, and sharing, attachments and subtasks are available when the save lands

#### Scenario: Empty title
- **WHEN** a user submits a draft whose title is empty or only whitespace
- **THEN** nothing is created and the draft stays open with a validation message

#### Scenario: Title too long
- **WHEN** a user submits a title longer than 200 characters
- **THEN** nothing is created and a validation message is shown on the draft

#### Scenario: Leaving the title
- **WHEN** a user moves from the title to the description of a draft
- **THEN** nothing is created yet

#### Scenario: Description and due date first
- **WHEN** a user types a description and picks a due date in a draft and then submits the title
- **THEN** the card is created with that title, description and due date

#### Scenario: The save fails
- **WHEN** the card's save fails
- **THEN** the failure is shown in the save activity, with Recover draft to reopen what was written

#### Scenario: Dismissed
- **WHEN** a user dismisses a draft that was never submitted
- **THEN** no card is created

#### Scenario: Before the card exists
- **WHEN** a draft is open
- **THEN** it says that sharing, attachments and subtasks come once the card is created

#### Scenario: Long list
- **WHEN** a user has scrolled to the bottom of a long list
- **THEN** the pad is still in view and opens a draft

#### Scenario: Next color
- **WHEN** the pad's top sheet is pink and a user opens it and submits without choosing a color
- **THEN** the new todo is pink

#### Scenario: Reduced motion
- **WHEN** a user who prefers reduced motion presses the pad
- **THEN** the draft opens without the tear-off animation

#### Scenario: Choosing a note
- **WHEN** a user presses the pad and chooses a note
- **THEN** the draft has no due date, and the card created is a note

### Requirement: Edit a field in place
The system SHALL let a user edit a card's title, description and due date on its note, without opening another screen or dialog and without an edit mode. Selecting a field makes only that field editable; it saves when the user leaves it or presses Enter in a title, and Escape puts back what it held. Anyone on the card can edit all three fields; a viewer who cannot sees plain text with no way to edit. A field being edited SHALL look exactly like the text it replaces, with no border, background or outline, with the same font, size and lines, and with the caret where the user selected it.

#### Scenario: Edit the title
- **WHEN** a member selects a todo's title, changes it and presses Enter
- **THEN** the new title is shown on the note and persists after reload, and the description and due date are untouched

#### Scenario: Edit the description
- **WHEN** a user selects the description, changes it and selects elsewhere
- **THEN** the new description is saved and shown

#### Scenario: Escape
- **WHEN** a user changes a field and presses Escape
- **THEN** the field shows what it held before and nothing is saved

#### Scenario: Same lines, caret where clicked
- **WHEN** a user selects a long title or a description of several lines partway along
- **THEN** the field has the same lines and size as the shown text, adds no border or background, and the caret is where they selected

#### Scenario: Nothing changed
- **WHEN** a user selects a field and leaves it without changing it
- **THEN** no save is made

#### Scenario: Invalid title
- **WHEN** a user empties a title or makes it longer than 200 characters and leaves it
- **THEN** the previous title is kept and a validation message is shown on the title

#### Scenario: Cannot edit
- **WHEN** a user who is not on the card can read it
- **THEN** its title, description and due date are shown as plain text with no edit control
