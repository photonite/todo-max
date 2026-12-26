## MODIFIED Requirements

### Requirement: A bad file creates nothing
The whole file SHALL be checked before anything is created. A file that is not an app export, is of a newer version than the app understands, is over the size limit or holds more than 500 cards, nests deeper than a card can, or holds data the app would not accept from a person (a title, a link, a date, a color) SHALL create nothing and SHALL say what was wrong.

#### Scenario: Not an export
- **WHEN** Sam chooses a file that is not JSON, or JSON that is not an export
- **THEN** he is told it is not an export file and nothing is created

#### Scenario: Newer version
- **WHEN** Sam chooses a file whose version is newer than the app knows
- **THEN** he is told the file is from a newer version and nothing is created

#### Scenario: Too deep
- **WHEN** a file nests cards deeper than the app allows
- **THEN** nothing is created and he is told why

#### Scenario: Invalid value
- **WHEN** a file holds an attachment link that is not http or https
- **THEN** nothing is created and he is told which card it was

#### Scenario: Failure part-way
- **WHEN** something fails after some of an import's boards and cards were made
- **THEN** none of them is kept, and Sam is told the import did not happen

## ADDED Requirements

### Requirement: All of an import or none of it
An import SHALL be made all at once or not at all. Something failing part-way, or the request being stopped before it ends, SHALL NOT leave any of its boards or cards behind, so importing the same file again makes one copy.

#### Scenario: Stopped before the end
- **WHEN** the request making an import is stopped part-way, by its time limit or because the server stops
- **THEN** none of the import is kept, and importing the file again makes one copy, not two

#### Scenario: A large file
- **WHEN** Sam imports a file of 500 cards
- **THEN** it is made whole, well within the time a request is given
