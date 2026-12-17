# attachments Specification

## Purpose
Lets a todo or subtask hold the files and pages it is about, as named links, so the people on it can find them without searching the conversation.

## Requirements

### Requirement: Attach a link
The system SHALL let anyone who is on a todo or subtask attach an `http` or `https` address to it with a name of up to 200 characters, up to 20 attachments per todo. A blank name SHALL default to the address's host. Other schemes MUST be refused, through the UI or directly. The system MUST NOT fetch the address.

#### Scenario: With a name
- **WHEN** Sam attaches `https://figma.com/file/abc` as "Floor plan"
- **THEN** everyone on the todo sees "Floor plan" attached to it

#### Scenario: Without a name
- **WHEN** Sam attaches `https://figma.com/file/abc` and leaves the name empty
- **THEN** the attachment is named "figma.com"

#### Scenario: Unsafe address
- **WHEN** anyone tries to attach `javascript:alert(1)`
- **THEN** nothing is attached and they are told to enter a web address

#### Scenario: Not on the todo
- **WHEN** a user who is not on a todo requests to attach something to it
- **THEN** nothing is attached

#### Scenario: Too many
- **WHEN** a todo has 20 attachments and someone adds another
- **THEN** nothing is attached and they are told the limit

### Requirement: Attach from Google Drive
Where the server is configured for it, the system SHALL offer to pick files with Google's file picker and attach each with its Drive name and link. Access SHALL be limited to the files picked and requested only when the person chooses this option. An access token MAY be reused in the page's memory until it expires or the person signs out. It MUST NOT be persisted or sent to the server.

#### Scenario: Picking
- **WHEN** Sam chooses Drive and picks "Budget 2027"
- **THEN** "Budget 2027" is attached and opens that file

#### Scenario: Cancelled or refused
- **WHEN** Sam closes the picker or declines Google's consent
- **THEN** nothing is attached and pasting a link still works

#### Scenario: Not configured
- **WHEN** the server has no picker configuration
- **THEN** no Drive option is shown

### Requirement: Attachments on the todo
The system SHALL list a todo's attachments on its screen, in the order added, each with its name and an icon for its kind (Google Doc, Sheet, Slides, Drive, or a plain link), opening in a new tab. They SHALL be visible to exactly the people who can see the todo.

#### Scenario: Opening
- **WHEN** Mia selects "Floor plan"
- **THEN** the address opens in a new tab and the todo stays open

#### Scenario: Invited to a subtask
- **WHEN** Luca is invited only to a subtask
- **THEN** Luca sees the subtask's attachments and none of the todos above it

#### Scenario: Live
- **WHEN** Alaa has the todo open and Sam attaches a file
- **THEN** Alaa sees it within a few seconds

### Requirement: Remove an attachment
The system SHALL let the person who attached something, and anyone who manages the todo, remove it after confirming. Others MUST NOT, through the UI or directly. Deleting a todo SHALL delete its attachments.

#### Scenario: Own attachment
- **WHEN** Sam removes an attachment Sam added
- **THEN** it is gone for everyone

#### Scenario: Someone else's
- **WHEN** Mia, who does not manage the todo, requests to remove Sam's attachment
- **THEN** it stays

### Requirement: Attachments on a note
A board note SHALL show how many attachments its todo has, named for assistive technology, and nothing when there are none.

#### Scenario: Two files
- **WHEN** a todo has two attachments
- **THEN** its note shows a paperclip and 2, announced as "2 attachments"

### Requirement: What attaching does and doesn't do
Before something is attached, the system SHALL tell the person that attaching does not give anyone access to the file, and that everyone on the todo, including people invited later, will see its name. The privacy page SHALL say what is stored and how Google Drive is used.

#### Scenario: Attach box
- **WHEN** Sam opens the attach box
- **THEN** Sam is told to make sure the others can open the file, and that they will see its name
