# Spec Delta

## MODIFIED Requirements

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

### Requirement: List own todos
The system SHALL show a signed-in user the todos they own and the todos shared with them that they accepted, with the todos they pinned first and the rest after, each group newest first. A due date does not affect the order.

#### Scenario: Pinned and unpinned todos
- **WHEN** a user has pinned an older todo and opens their list
- **THEN** that todo appears above newer unpinned todos

#### Scenario: User has todos
- **WHEN** a user with several todos opens their list
- **THEN** all of their todos are shown, newest first, each with its status

#### Scenario: User has no todos
- **WHEN** a user with no todos opens their list
- **THEN** an empty state invites them to create one

#### Scenario: Accepted todo
- **WHEN** a user has accepted a todo shared by someone else
- **THEN** it appears in their list, labelled with the owner's name

#### Scenario: Shared-out todo
- **WHEN** someone has accepted a todo the user owns
- **THEN** it appears in the owner's list, labelled with the recipient's name

### Requirement: Complete and reopen a todo
The system SHALL let the owner move a todo between the statuses `open` and `done` while it has no recipient. Status changes for a todo with a recipient follow the `todo-sharing` capability.

#### Scenario: Mark as done
- **WHEN** the owner marks an `open` todo as done
- **THEN** its status becomes `done` and persists after reload

#### Scenario: Reopen
- **WHEN** the owner reopens a `done` todo that has no recipient
- **THEN** its status becomes `open`

### Requirement: Todos are private to their owner
The system MUST NOT let a user read, change, or delete a todo owned by another user, except as granted by an accepted share or shown by a link preview under the `todo-sharing` capability. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Reading another user's todo
- **WHEN** user B requests a todo owned by user A, not shared with B, by its identifier
- **THEN** none of the todo's data is returned

#### Scenario: Changing another user's todo
- **WHEN** user B sends an update or delete for a todo owned by user A and not shared with B
- **THEN** the todo is unchanged
