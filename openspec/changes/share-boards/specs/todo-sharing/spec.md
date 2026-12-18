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
- **WHEN** anyone requests a status change not described above, such as `in_progress` on a todo with no direct members or board-derived access
- **THEN** the status is unchanged

#### Scenario: Undone completion
- **WHEN** the person who just marked an `in_progress` todo done undoes it in time
- **THEN** its status becomes `in_progress` for everyone

## ADDED Requirements

### Requirement: Start a board-shared open todo
A board member SHALL be able to start an `open` todo with no direct members directly as `in_progress` without creating direct membership.

#### Scenario: Board member starts an open todo
- **WHEN** a board member starts an `open` todo on the board that has no direct members
- **THEN** its status becomes `in_progress` without adding a direct todo member

### Requirement: Board-derived todo access
A current member of a shared board SHALL have the same card actions as a direct todo member for cards on that board, as defined by `Member permissions` and `Group progress`. Board-derived access SHALL NOT create or change direct todo membership, appear in the todo's collaborator list, or make board members recipients of per-todo notifications. Joining or leaving a board SHALL NOT change a todo's status, activity or direct members.

#### Scenario: Board member acts on a card
- **WHEN** a board member changes a card's status or editable content through the board
- **THEN** the action is allowed under the same rules as for a direct todo member

#### Scenario: Board member is not a todo collaborator
- **WHEN** a todo owner or direct member views that todo's collaborators
- **THEN** board-derived members are not listed as direct collaborators

#### Scenario: Board membership changes
- **WHEN** a person joins or leaves a board that contains a todo
- **THEN** the todo's status, activity and direct todo memberships remain unchanged

#### Scenario: Board member is not a notification recipient
- **WHEN** a per-todo notification is sent for a card on a shared board
- **THEN** a person receives it only if they independently qualify as a notification recipient, not solely because they belong to the board

#### Scenario: Board access is revoked
- **WHEN** a person's board membership ends and they have no ownership or direct todo-sharing access to a card on that board
- **THEN** board-derived access to the card ends

#### Scenario: Other access remains
- **WHEN** a person's board membership ends but they own the card or remain a direct todo member
- **THEN** their independent access remains
