# Spec Delta

## ADDED Requirements

### Requirement: Frames that say what a note means
The system SHALL offer four sticker frames that carry a meaning: urgent (a red exclamation mark), idea (a lightbulb), done (a green tick) and deadline (a clock). They SHALL be available wherever frames are chosen, in the sticker group, and SHALL behave like the other sticker frames.

#### Scenario: Choosing urgent
- **WHEN** Lena opens the frame picker on "book venue"
- **THEN** the sticker group offers urgent, idea, done and deadline, each drawn large enough to tell apart

#### Scenario: Marking a note urgent
- **WHEN** Lena chooses the urgent frame while shared styling is off
- **THEN** the note shows a red exclamation mark on a corner and a red border, and only Lena sees it

#### Scenario: On a shared board
- **WHEN** the board shares styling and Lena chooses the deadline frame
- **THEN** everyone viewing the board sees the clock

#### Scenario: Readable
- **WHEN** a note has any of the four frames
- **THEN** its title and text stay readable and are not covered

#### Scenario: Names
- **WHEN** the language is Spanish or Arabic
- **THEN** the four frames have names in that language
