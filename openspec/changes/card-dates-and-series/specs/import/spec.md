# Spec Delta

## MODIFIED Requirements

### Requirement: What comes back
An import SHALL restore, for every card in the file, its title, kind, description, due date, time and zone, repeat rule, kept occurrences with their dates and states, status, attachments and sub-cards at every level, and for each top-level card its color, paper, frame and size. A file from before repeat rules existed SHALL import as it did. Everything SHALL belong to the person importing.

#### Scenario: Status is kept
- **WHEN** Sam imports a file in which "book flights" was done
- **THEN** the new "book flights" is done and the others are as they were

#### Scenario: In progress is kept inside a card
- **WHEN** Sam imports a file in which the sub-todo "book flights" was in progress
- **THEN** the new "book flights" is in progress

#### Scenario: A top-level todo in progress comes in open
- **WHEN** Sam imports a file in which a top-level todo was in progress
- **THEN** the new todo is open, because only a todo on a shared board can be started and an imported one is no one else's

#### Scenario: Finished todo with finished parts
- **WHEN** Sam imports a done todo whose sub-tasks were all done
- **THEN** the todo and every sub-task are done

#### Scenario: Own cards
- **WHEN** Sam imports a file Lena exported
- **THEN** every card in it belongs to Sam, with no one else on it

#### Scenario: A series comes back
- **WHEN** Sam imports a file holding a weekly series with a done occurrence and a written occurrence
- **THEN** the new series repeats weekly from the same date, the done occurrence is done and the written one holds what was written

#### Scenario: An older file
- **WHEN** Sam imports a file exported before repeat rules existed
- **THEN** it imports as it did before, with no card repeating

#### Scenario: A rule the app refuses
- **WHEN** a file holds a rule that is not an allowed shape
- **THEN** nothing is imported and Sam is told which card is wrong
