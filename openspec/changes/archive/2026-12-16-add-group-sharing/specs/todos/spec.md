# Spec Delta

## MODIFIED Requirements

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
- **WHEN** one or more people have joined a todo the user owns
- **THEN** it appears in the owner's list, labelled with the members' names, abbreviated to a count when they do not fit
