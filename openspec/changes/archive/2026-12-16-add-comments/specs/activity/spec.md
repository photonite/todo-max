# Spec Delta

## MODIFIED Requirements

### Requirement: Activity is shared by all participants
The system SHALL show a todo's activity to its owner and all of its current members, including entries from before a member joined. It MUST NOT return any of it to anyone else, and no participant can add, change or delete entries directly.

#### Scenario: Later joiner
- **WHEN** Mia joins a todo that Sam accepted and started last week
- **THEN** she sees the entries for Sam accepting and starting it

#### Scenario: Outsider
- **WHEN** a user who is neither the owner nor a current member requests a todo's activity
- **THEN** no entries are returned

#### Scenario: Removed member
- **WHEN** a member has been removed or has left
- **THEN** they can no longer read the todo's activity

#### Scenario: Forging or erasing
- **WHEN** the owner or a member sends a direct request to insert, change or delete an activity entry
- **THEN** the activity is unchanged

#### Scenario: Former participants
- **WHEN** someone who acted on the todo has since left or been removed
- **THEN** their entries remain, with their name as it was at the time

#### Scenario: Todo deleted
- **WHEN** the owner deletes the todo
- **THEN** its activity is deleted with it

### Requirement: Activity on the todo screen
The system SHALL show the activity on the todo's screen as one small line per entry, naming the viewer as "You", in a single timeline with the todo's comments, ordered oldest first. It SHALL show the five most recent entries at first, reveal older ones ten at a time above them, and SHALL add new entries without a reload. Joining, starting and finishing are conveyed by their entries, without a separate status line.

#### Scenario: Own actions
- **WHEN** Sam views an entry for something Sam did
- **THEN** it begins with "You"

#### Scenario: Events and comments together
- **WHEN** Sam comments "found a flight" and then marks the todo done
- **THEN** the timeline shows Sam's comment and, below it, a smaller line saying Sam marked this done

#### Scenario: Long activity
- **WHEN** a todo has more entries than are shown at first
- **THEN** the newest five are shown, with a control above them that says how many older entries it will reveal

#### Scenario: Revealing a page
- **WHEN** a todo has 30 entries and a participant selects "Show 10 older"
- **THEN** the newest fifteen are shown, with controls to show 10 more or to show less

#### Scenario: Last page
- **WHEN** two older entries remain hidden
- **THEN** the control reads "Show 2 older", and it is gone once they are shown

#### Scenario: Collapsing
- **WHEN** a participant has revealed older entries and selects "Show less"
- **THEN** only the newest five are shown again

#### Scenario: Live
- **WHEN** Alaa has a todo's screen open and Sam starts it
- **THEN** "Sam started this" appears within a few seconds

#### Scenario: Older todo
- **WHEN** a participant opens a todo that has no recorded events and no comments
- **THEN** the section says there is no activity yet

## ADDED Requirements

### Requirement: Comment changes are recorded
The system SHALL record in a todo's activity when a comment is edited, with its earlier and new text, and when a comment is deleted, with who deleted it and whose comment it was. When a comment is deleted, the text in its earlier entries MUST be removed.

#### Scenario: Edited
- **WHEN** Sam edits their comment
- **THEN** the activity says Sam edited a comment, and both versions can be shown

#### Scenario: Deleted by the owner
- **WHEN** Alaa deletes Sam's comment
- **THEN** the activity says to Sam that Alaa deleted their comment, without its text

#### Scenario: History of a deleted comment
- **WHEN** a comment that was edited twice is deleted
- **THEN** no activity entry contains any of its versions
