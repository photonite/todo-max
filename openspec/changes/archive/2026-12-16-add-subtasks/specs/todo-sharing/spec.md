# Spec Delta

## MODIFIED Requirements

### Requirement: Group progress
A shared top-level todo SHALL have one status for everyone. Any member can move it from `accepted` to `in_progress`; the owner or any member can mark it `done`; the owner or any member can reopen it. A reopened todo that has members becomes `accepted`, except that undoing a completion restores the previous status as defined by the `todos` capability.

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
- **WHEN** an owner who is not assigned it requests `in_progress` on a shared todo
- **THEN** the status is unchanged

#### Scenario: Invalid transition
- **WHEN** anyone requests a status change not described above, such as `in_progress` on a todo with no members
- **THEN** the status is unchanged

#### Scenario: Undone completion
- **WHEN** the person who just marked an `in_progress` todo done undoes it in time
- **THEN** its status becomes `in_progress` for everyone

### Requirement: Invite people by email
The system SHALL let the owner invite any number of email addresses to a todo, at once or over time. Each invite has its own unguessable URL that only its address can accept. Only the owner can invite, except that the owner of any todo above a subtask can also invite to the subtask.

#### Scenario: Several addresses
- **WHEN** the owner invites `sam@example.com` and `mia@example.com` to the same todo
- **THEN** two pending invites exist, each with its own URL

#### Scenario: Inviting more people later
- **WHEN** the owner invites another address to a todo that already has members
- **THEN** the invite is created and existing members are unaffected

#### Scenario: Invalid address
- **WHEN** one of the entered addresses is not an email address
- **THEN** no invite is created for it and a validation message names it

#### Scenario: Already invited or joined
- **WHEN** the owner invites an address that already has a pending invite or belongs to a current member
- **THEN** no duplicate invite or member is created

#### Scenario: Withdraw a pending invite
- **WHEN** the owner removes an invite that has not been accepted
- **THEN** its URL stops working and nobody is notified

#### Scenario: Not the owner
- **WHEN** a member or any other user tries to invite someone to the todo
- **THEN** no invite is created

#### Scenario: Parent owner invites to a member's subtask
- **WHEN** Alaa owns a todo, Sam added a subtask to it, and Alaa invites an address to that subtask
- **THEN** the invite is created

### Requirement: Reusable invite link
The system SHALL let the owner turn on one invite link per todo that any number of people can join through until it is turned off. For a subtask, the owner of any todo above it can also create, replace and turn off the link. The link's URL is shown when it is created and is not retrievable later.

#### Scenario: Several people join
- **WHEN** two different users accept the same active link
- **THEN** both become members

#### Scenario: Turn the link off
- **WHEN** the owner turns the link off
- **THEN** its URL stops working, and people who already joined remain members

#### Scenario: Copy a new link
- **WHEN** the owner asks for a new link while one is active
- **THEN** a new URL is issued, the previous URL stops working, and current members are unaffected

#### Scenario: Not the owner
- **WHEN** a user who does not own the todo tries to create, replace or turn off its link
- **THEN** nothing changes

## ADDED Requirements

### Requirement: Progress on a subtask
A subtask SHALL be `open`, `in_progress` or `done`, and anyone on it can move it between them. It MUST NOT become `accepted`, whoever joins or leaves.

#### Scenario: Starting a subtask
- **WHEN** anyone on an `open` subtask starts it
- **THEN** its status becomes `in_progress`

#### Scenario: Reopening a subtask
- **WHEN** anyone on a `done` subtask reopens it
- **THEN** its status becomes `open`

#### Scenario: Someone joins
- **WHEN** a person accepts an invite to an `open` subtask
- **THEN** its status stays `open`

### Requirement: An assigned owner can start
The owner of a shared top-level todo SHALL be able to start it while they are one of its assignees.

#### Scenario: Owner assigned
- **WHEN** an owner who has assigned their shared `accepted` todo to themselves starts it
- **THEN** its status becomes `in_progress`
