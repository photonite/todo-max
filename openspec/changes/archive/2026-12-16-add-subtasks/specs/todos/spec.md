# Spec Delta

## MODIFIED Requirements

### Requirement: List own todos
The system SHALL show a signed-in user the todos they own and the todos shared with them that they accepted. They are shown as a board of sticky notes. Todos that are not done come first, and done todos are grouped in a collapsed "Done" section below them. Within each, the todos the user pinned come first and the rest after, each newest first. A due date does not affect the order.
#### Scenario: Pinned and unpinned todos
- **WHEN** a user has pinned an older todo that is not done and opens their list
- **THEN** that todo appears above newer unpinned todos

#### Scenario: User has todos
- **WHEN** a user with several todos that are not done opens their list
- **THEN** all of them are shown, newest first, one note each with its owner's photo, its title and any due date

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
- **THEN** those todos are behind a collapsed "Done (3)" section below the rest, which the user can expand

#### Scenario: Pinned and done
- **WHEN** a pinned todo is marked done
- **THEN** it moves into the Done section, above the unpinned done todos

#### Scenario: Completing and reopening from the list
- **WHEN** a user uses a note's completion control
- **THEN** the todo is marked done or reopened without its screen opening

### Requirement: Todos are private to their owner
The system MUST NOT let a user read, change, or delete a todo owned by another user, except as granted by an accepted share, as granted on a subtask by access to its parent under the `subtasks` capability, or shown by a link preview under the `todo-sharing` capability. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Reading another user's todo
- **WHEN** user B requests a todo owned by user A, not shared with B, by its identifier
- **THEN** none of the todo's data is returned

#### Scenario: Changing another user's todo
- **WHEN** user B sends an update or delete for a todo owned by user A and not shared with B
- **THEN** the todo is unchanged

## ADDED Requirements

### Requirement: Subtasks in the list
The system SHALL leave a subtask out of the user's list when the user can see its parent and has not pinned the subtask.

#### Scenario: Not pinned
- **WHEN** a user opens their list and is on a todo that has subtasks
- **THEN** the todo has a note and its subtasks do not

#### Scenario: Pinned
- **WHEN** the user has pinned one of those subtasks
- **THEN** that subtask also has a note, among their pinned todos
