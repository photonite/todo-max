# Spec Delta

## MODIFIED Requirements

### Requirement: Changes to a todo are recorded
The system SHALL record an activity entry, with the person responsible and the time, when a todo is created or renamed, when its due date, its time or its time zone is set, changed or cleared, and when its description changes. Renames, due date changes, time changes and description edits SHALL keep both the previous and the new value.

#### Scenario: Created
- **WHEN** Lena creates a todo
- **THEN** its activity shows that Lena created it

#### Scenario: Renamed
- **WHEN** the owner renames a todo from "Trip" to "Plan the trip"
- **THEN** its activity shows that the owner renamed it, with both titles

#### Scenario: Due date
- **WHEN** the owner sets, changes or clears the due date
- **THEN** its activity shows which of the three happened, with the dates involved

#### Scenario: Time
- **WHEN** the owner changes the time of a todo from 10:00 to 11:00 Madrid
- **THEN** its activity shows the change, with both times and their zones

#### Scenario: Description edited
- **WHEN** a member changes the description
- **THEN** its activity shows that member's name, and the old and new text can be viewed

#### Scenario: Several fields in one save
- **WHEN** the owner changes the title and the due date in one save
- **THEN** a rename entry and a due date entry are both recorded

#### Scenario: Nothing recorded
- **WHEN** someone saves without changing anything, changes only the color or paper, or pins or unpins the todo
- **THEN** no activity entry is added

## ADDED Requirements

### Requirement: Changes to a series are recorded
The system SHALL record an activity entry on the series, with the person responsible and the time, when its repeat rule is set, changed or removed, keeping the previous and the new rule in words, and when one of its occurrences is marked done, skipped, or has either undone, naming the occurrence's date.

#### Scenario: Rule changed
- **WHEN** Lena changes "1:1 with Sam" from every week on Monday to every 2 weeks on Monday
- **THEN** its activity shows that Lena changed the rule, with both rules in words

#### Scenario: Occurrence done
- **WHEN** Sam ticks the 4 March occurrence of "water plants"
- **THEN** its activity shows that Sam completed 4 March

#### Scenario: Occurrence skipped and unskipped
- **WHEN** Lena skips 29 December and then undoes it
- **THEN** its activity shows both, with the date
