# assignment Specification

## Purpose
Lets the people on a todo say who it is for: no one, one person or several of them, so that everyone can see who is doing what and the people it is given to know.

## Requirements

### Requirement: Assign and unassign
The system SHALL let anyone who is on a todo or subtask assign it to any number of the people on it, including themselves, and unassign any of them. A new todo is assigned to no one.

#### Scenario: One person
- **WHEN** Lena assigns "find a hotel" to Mia
- **THEN** everyone on it sees that it is for Mia

#### Scenario: Several people
- **WHEN** Lena assigns it to Mia and Sam
- **THEN** both are shown as assignees

#### Scenario: Taking it
- **WHEN** Sam assigns an unassigned subtask to themselves
- **THEN** Sam is its assignee

#### Scenario: Unassigning
- **WHEN** Mia removes the last assignee
- **THEN** the todo is assigned to no one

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

### Requirement: Assigning someone who hasn't joined yet
Someone who manages a todo SHALL be able to assign it to a pending email invite, or invite a new address and assign it in one step. It becomes an assignment when the invite is accepted and is dropped if the invite is declined or withdrawn. Only people who can see the invite's address see it.

#### Scenario: One step
- **WHEN** Lena types Nora's address into the assign list of "book flights" and confirms
- **THEN** Nora is emailed an invite to "book flights", and once Nora accepts it is assigned to them

#### Scenario: Declined
- **WHEN** the invite is declined or withdrawn
- **THEN** the todo is not assigned to that person

### Requirement: Assignment does not lock
Being assigned or not SHALL NOT affect who can complete or reopen a todo. One completion finishes it, however many assignees it has.

#### Scenario: Someone else ticks it
- **WHEN** a todo is assigned to Mia and Sam marks it done
- **THEN** it is done

#### Scenario: Several assignees
- **WHEN** a todo is assigned to Mia and Sam, and Mia marks it done
- **THEN** it is done for both

### Requirement: Assignees are shown
The system SHALL show a todo's assignees by photo, named on hover and to assistive technology, on its screen, on its line inside its parent, and on its board note. A todo assigned to the viewer SHALL say so.

#### Scenario: On a line
- **WHEN** "book flights" is assigned to Sam
- **THEN** its line inside the trip shows Sam's photo

#### Scenario: For the viewer
- **WHEN** Sam sees a note for a todo assigned to Sam
- **THEN** the note marks it as assigned to them, in more than color

#### Scenario: No one
- **WHEN** a todo has no assignees
- **THEN** its screen offers to assign it and its line shows no photo

### Requirement: Telling the assignee
When a person is assigned a todo by someone else, the system SHALL notify them in the app and schedule an email, under the existing delay and dropping rules. Assigning oneself and unassigning SHALL notify nobody.

#### Scenario: Given to you
- **WHEN** Lena assigns "find a hotel" to Mia
- **THEN** Mia is notified that Lena gave her the todo, and is emailed if it is unread after the delay

#### Scenario: Taken back in time
- **WHEN** Mia is unassigned before the email is due
- **THEN** no email is sent

#### Scenario: Taking it yourself
- **WHEN** Sam assigns a todo to themselves
- **THEN** no notification or email is created

#### Scenario: A board member
- **WHEN** Lena assigns a todo on a shared board to Ana, who is a member of that board and not otherwise on the todo
- **THEN** Ana is notified and emailed like anyone else who is assigned, though she receives nothing else about the todo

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

### Requirement: Assignment is recorded
The system SHALL record in a todo's activity who assigned or unassigned whom.

#### Scenario: Assigned
- **WHEN** Lena assigns a todo to Mia
- **THEN** its activity says Lena gave this to Mia

#### Scenario: Taken
- **WHEN** Sam assigns it to themselves
- **THEN** its activity says Sam took this

### Requirement: One field for sharing and assigning
Where sharing and assigning appear on the same panel, they SHALL share one address field, with an option to assign the todo to the people being invited. Every field for inviting someone in order to assign them SHALL offer the same address suggestions as sharing.

#### Scenario: Invite and assign
- **WHEN** Lena invites Nora from the people panel of "book flights" with "It's for them" ticked
- **THEN** Nora is emailed an invite, and "book flights" is assigned to them once they accept

#### Scenario: Invited without assigning
- **WHEN** Lena invites Nora from that field with "It's for them" unticked
- **THEN** Nora is invited and the todo is not assigned to them

#### Scenario: Suggestions on a subtask
- **WHEN** Lena types part of a remembered or contact address into the assign list of a subtask
- **THEN** the matching addresses are offered, as they are when sharing
