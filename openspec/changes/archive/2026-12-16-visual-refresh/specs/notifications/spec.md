# Spec Delta

## ADDED Requirements

### Requirement: Notification list presentation
The notification list SHALL group notifications into Today and Earlier by the viewer's local date. Each entry SHALL show who did it, what they did, the todo's title and how long ago, and unread entries SHALL be marked by more than color. The list SHALL open as a sheet from the bottom on a small screen.

#### Scenario: Grouped
- **WHEN** Alaa was notified once this morning and once last week, and opens the list
- **THEN** the first is under Today and the second under Earlier

#### Scenario: Unread
- **WHEN** an entry was unread when the list was opened
- **THEN** it shows a dot and is announced as new until the list is closed

#### Scenario: On a phone
- **WHEN** a user opens the list at 375 pixels wide
- **THEN** it opens from the bottom of the screen without horizontal scrolling

### Requirement: Comment preview in the list
An entry about comments SHALL show the start of the latest comment by someone else on that todo, when the viewer can still read it. It MUST NOT show text the viewer can no longer read.

#### Scenario: A comment
- **WHEN** Mia comments "is friday ok?" on a todo Alaa is on and Alaa opens the list
- **THEN** the entry shows "is friday ok?"

#### Scenario: Deleted since
- **WHEN** Mia deletes that comment before Alaa opens the list
- **THEN** its text is not shown

#### Scenario: Access ended
- **WHEN** Alaa is no longer on the todo
- **THEN** no text from its comments is shown

### Requirement: Photo of who acted
A notification in the list SHALL show the photo of the person who acted when the viewer can see exactly one person by that name, and their initial otherwise.

#### Scenario: Someone on a shared todo
- **WHEN** Sam, who has a photo, comments on a todo shared with Alaa
- **THEN** the notification in Alaa's list shows Sam's photo
