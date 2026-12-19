## ADDED Requirements

### Requirement: Titles stay readable in narrow notes
A note's title SHALL keep its normal size when every word in it fits. When its longest word does not fit, the font SHALL shrink just enough for that word to fit, down to a floor of 14 pixels. Only a word that does not fit even at the floor SHALL be broken in the middle. This SHALL apply on the board, in the open note and in search results, and SHALL follow width changes.

#### Scenario: A title that fits
- **WHEN** Lena's note "Pack the tent" is shown at a width where every word fits
- **THEN** its title is shown at the normal size

#### Scenario: A word that does not fit at the normal size
- **WHEN** Sam opens the board on a 375px phone, where a note's title is about 104px wide, and a title has the word "Improvement"
- **THEN** the font is made smaller until "Improvement" fits on a line, and no word is broken

#### Scenario: A word that does not fit at the floor
- **WHEN** Marta's note is titled with a 70 character address that is wider than the note even at 14 pixels
- **THEN** the title stays at 14 pixels, the address is broken in the middle and stays inside the note

#### Scenario: The width changes
- **WHEN** the phone is turned so the notes are wider
- **THEN** titles that were shrunk go back to the normal size where their words now fit

#### Scenario: Another script
- **WHEN** a title is written in Arabic
- **THEN** it is fitted in the same way and keeps its direction
