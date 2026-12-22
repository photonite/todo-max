## MODIFIED Requirements

### Requirement: Only people already on it
The system MUST NOT assign a todo to a person who is not on it, and assigning MUST NOT give anyone access to anything. A person is on a todo when they own it, are a direct member of it or a todo above it, or are a member of a shared board it or a todo above it is on.

#### Scenario: Someone not on it
- **WHEN** a request assigns the trip to Luca, who is only on "find a hotel"
- **THEN** nothing changes

#### Scenario: Outsider assigns
- **WHEN** a user who is not on a todo requests to assign it or to read its assignees
- **THEN** nothing is changed or returned

#### Scenario: A member of its board
- **WHEN** Lena assigns a todo on a shared board to Ana, who is a member of that board and not a direct member of the todo
- **THEN** the todo is assigned to Ana, and nothing is given to her that she did not already have

#### Scenario: Not on the board
- **WHEN** a request assigns a todo on a shared board to someone who is not a member of that board and not otherwise on the todo
- **THEN** nothing changes

### Requirement: Assignees who lose access
When a person stops being on a todo, they SHALL stop being one of its assignees. This includes leaving or being removed from a shared board, and the todo being moved off it, when that was the only way they were on it.

#### Scenario: Removed
- **WHEN** Mia is assigned two subtasks of the trip and is removed from the trip
- **THEN** neither is assigned to her, and their other assignees are unchanged

#### Scenario: Leaves the board
- **WHEN** Ana is assigned a todo on a shared board only because she is a member of that board, and she leaves it
- **THEN** the todo is no longer assigned to her

#### Scenario: Moved off the board
- **WHEN** a todo assigned to Ana through a shared board is moved off that board
- **THEN** it is no longer assigned to her, and it is not assigned to her again if it is moved back

#### Scenario: Still on it another way
- **WHEN** Ana is assigned a todo, is also a direct member of it, and leaves the shared board it is on
- **THEN** the todo stays assigned to her
