# Spec Delta

## ADDED Requirements

### Requirement: Profile photos
The system SHALL show the people on a todo with their Google profile photo, and with colored initials when they have none or it cannot be loaded. A photo SHALL be visible only to people who can already see that person's name, and MUST only be loaded from Google's profile image host.

#### Scenario: Member with a photo
- **WHEN** Alice opens a todo that Sam is a member of and Sam has a Google photo
- **THEN** she sees Sam's photo next to Sam's name

#### Scenario: No photo
- **WHEN** a person has no photo, or their photo fails to load
- **THEN** their initials are shown in its place

#### Scenario: Photo address on another host
- **WHEN** a user sets their account's photo address to a server that is not Google's profile image host
- **THEN** it is not stored as their photo and nobody's browser requests it

#### Scenario: Not connected
- **WHEN** a user who shares no todo with Sam requests Sam's profile
- **THEN** neither Sam's name nor Sam's photo is returned

#### Scenario: Before joining
- **WHEN** someone views an invite link they have not accepted
- **THEN** no profile photos are shown

## MODIFIED Requirements

### Requirement: Member permissions
A member SHALL be able to read the todo, change its status and edit its description. A member MUST NOT change the title, due date, color, paper or owner, delete the todo, or add or remove other people. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Member edits the description
- **WHEN** a member saves a valid description
- **THEN** the owner and the other members see the new description

#### Scenario: Member changes a protected field
- **WHEN** a member sends a request to change the title, due date, color or paper
- **THEN** the field is unchanged

#### Scenario: Member deletes
- **WHEN** a member sends a request to delete the todo
- **THEN** the todo still exists

#### Scenario: Member removes someone else
- **WHEN** a member sends a request to remove another member
- **THEN** that person is still a member

### Requirement: Group progress
A shared todo SHALL have one status for everyone. Any member can move it from `accepted` to `in_progress`; the owner or any member can mark it `done`; the owner or any member can reopen it. A reopened todo that has members becomes `accepted`, except that undoing a completion restores the previous status as defined by the `todos` capability.

#### Scenario: A member starts work
- **WHEN** any member starts an `accepted` todo
- **THEN** its status becomes `in_progress` for everyone

#### Scenario: Anyone involved completes it
- **WHEN** the owner or any member marks an `accepted` or `in_progress` todo as done
- **THEN** its status becomes `done` for everyone

#### Scenario: Anyone involved reopens it
- **WHEN** the owner or any member reopens a `done` todo that has members
- **THEN** its status becomes `accepted`

#### Scenario: Owner cannot start
- **WHEN** the owner requests `in_progress` on a shared todo
- **THEN** the status is unchanged

#### Scenario: Invalid transition
- **WHEN** anyone requests a status change not described above, such as `in_progress` on a todo with no members
- **THEN** the status is unchanged

#### Scenario: Undone completion
- **WHEN** the person who just marked an `in_progress` todo done undoes it in time
- **THEN** its status becomes `in_progress` for everyone
