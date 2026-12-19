# comments Specification

## Purpose
Lets the people on a todo talk about it where it is: short messages from the owner and members, shown alongside what has happened on the todo.

## Requirements

### Requirement: Post a comment
The system SHALL let a todo's owner and each of its current members post a text comment of 1 to 2000 characters after trimming whitespace. A comment SHALL be shown with its author's photo and name, naming the viewer as "You", its time, and its line breaks preserved.

#### Scenario: Member comments
- **WHEN** Sam, a member, posts "found a flight"
- **THEN** everyone on the todo sees it from Sam, and Sam sees it from "You"

#### Scenario: Own todo, not shared
- **WHEN** the owner of a todo with no members posts a comment
- **THEN** it is saved and shown

#### Scenario: Empty
- **WHEN** a user submits only spaces or line breaks
- **THEN** no comment is created

#### Scenario: Invisible characters only
- **WHEN** a user submits only zero-width characters
- **THEN** no comment is created

#### Scenario: Too long
- **WHEN** a user submits more than 2000 characters
- **THEN** no comment is created, the user is told the limit, and their text stays in the input

#### Scenario: Sending fails
- **WHEN** posting fails
- **THEN** the user is told, and their text stays in the input

### Requirement: Comments are private to the todo
The system MUST return a todo's comments only to its owner and its current members, including comments from before a member joined. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Later joiner
- **WHEN** Mia joins a todo that has comments from last week
- **THEN** she sees them

#### Scenario: Outsider
- **WHEN** a user who is not on the todo requests or posts comments on it
- **THEN** nothing is returned and nothing is created

#### Scenario: Removed member
- **WHEN** a member has been removed or has left
- **THEN** they can no longer read, post, edit or delete comments on that todo

#### Scenario: Before joining
- **WHEN** someone opens an invite link or invitation they have not accepted
- **THEN** no comments are shown or returned

#### Scenario: Posting as someone else
- **WHEN** a participant sends a direct request to create a comment with another person as its author
- **THEN** no such comment is created

#### Scenario: Todo deleted
- **WHEN** the owner deletes the todo
- **THEN** its comments are deleted with it

### Requirement: Edit a comment
The system SHALL let a comment's author change its text in place, under the same length rules as posting, and SHALL mark a changed comment as edited. Nobody else can change it. Earlier versions SHALL be kept in the todo's activity until the comment is deleted. While a comment is being edited, the input for a new comment SHALL be hidden.

#### Scenario: Author edits
- **WHEN** Sam changes their comment from "12th" to "14th"
- **THEN** everyone sees "14th", marked as edited, and the activity says Sam edited their comment, with "12th" available under it

#### Scenario: New comment input while editing
- **WHEN** a user starts editing a comment
- **THEN** the input for a new comment is hidden until they save or cancel, and anything already typed in it is still there

#### Scenario: Owner tries to edit a member's comment
- **WHEN** the owner sends a request to change Sam's comment
- **THEN** the comment is unchanged

### Requirement: Delete a comment
The system SHALL let a comment's author, and the todo's owner, delete it after confirming. A deleted comment SHALL disappear from the timeline, the activity SHALL record that it was deleted and by whom, and its text and earlier versions MUST NOT be retained.

#### Scenario: Author deletes
- **WHEN** Sam deletes their comment and confirms
- **THEN** it disappears for everyone and its text is no longer stored

#### Scenario: Deleting an edited comment
- **WHEN** Sam edits their comment and later deletes it
- **THEN** neither its last text nor any earlier version is stored

#### Scenario: Owner deletes a member's comment
- **WHEN** the owner deletes Sam's comment
- **THEN** it disappears for everyone

#### Scenario: Member tries to delete someone else's
- **WHEN** Mia sends a request to delete Sam's comment
- **THEN** the comment is unchanged

### Requirement: Comments by former participants
The system SHALL keep the comments of a person who has left or been removed, with their name as it was when they posted.

#### Scenario: Author left
- **WHEN** Sam comments and later leaves the todo
- **THEN** those still on the todo see the comment, from Sam

### Requirement: Comments are live
The system SHALL show new, edited and deleted comments to everyone who has the todo's screen open, without a reload.

#### Scenario: New comment
- **WHEN** Lena has a todo open and Sam posts a comment on it
- **THEN** it appears for Lena within a few seconds

#### Scenario: Deleted while open
- **WHEN** Lena has a todo open and Sam deletes a comment that is on screen
- **THEN** it disappears for Lena within a few seconds

### Requirement: Links in comments
The system SHALL show `http` and `https` addresses in a comment as links that open in a new tab. Any other text, including other URL schemes and markup, MUST be shown as plain text. The system MUST NOT fetch a linked address.

#### Scenario: Web address
- **WHEN** a comment contains `https://example.com/menu`
- **THEN** the address is a link that opens in a new tab

#### Scenario: Unsafe scheme
- **WHEN** a comment contains `javascript:alert(1)` or `<img src=x onerror=alert(1)>`
- **THEN** it is shown as the text that was typed and nothing runs

#### Scenario: Trailing punctuation
- **WHEN** a comment reads "see https://example.com/menu."
- **THEN** the final full stop is not part of the link

### Requirement: Google file links
The system SHALL show a link to a Google Doc, Sheet, Slides presentation or Drive item as a chip with an icon and the label "Google Doc", "Google Sheet", "Google Slides" or "Google Drive", derived from the address alone.

#### Scenario: Sheet link
- **WHEN** a comment contains a `https://docs.google.com/spreadsheets/...` address
- **THEN** it is shown as a "Google Sheet" chip that opens that address in a new tab

#### Scenario: Look-alike host
- **WHEN** a comment contains `https://docs.google.com.example.net/spreadsheets/x`
- **THEN** it is shown as an ordinary link showing its full address

### Requirement: Comments look like a conversation
The system SHALL show each comment as a slip of paper in the todo's color and paper style, with its author's photo beside it and the author's name and a compact time below it. The viewer's own comments SHALL be on the right and other people's on the left. With a pointer that can hover, the edit and delete controls SHALL appear on hover or keyboard focus; without one they SHALL always be shown.

#### Scenario: Two people
- **WHEN** Sam views a todo with a comment from Sam and one from Lena
- **THEN** Sam's is on the right and Lena's is on the left

#### Scenario: Actions with a mouse
- **WHEN** a user with a mouse looks at their comment without pointing at it
- **THEN** its edit and delete controls are not visible, and they appear when the user points at the comment or moves keyboard focus into it

#### Scenario: Actions on a touch screen
- **WHEN** a user on a touch screen views their comment
- **THEN** its edit and delete controls are visible

### Requirement: The comment field fits a narrow screen
The field for writing a comment SHALL use the width of the open note on a narrow screen, and its placeholder SHALL stay on one line.

#### Scenario: Writing on a phone
- **WHEN** Ana opens a note on a 320px phone and looks at the comment field
- **THEN** the field spans the note and "Write something…" is on one line
