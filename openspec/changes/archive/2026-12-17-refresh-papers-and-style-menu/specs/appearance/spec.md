## ADDED Requirements

### Requirement: Papers are crisp and visible
Every paper's lines, dots, margin and texture SHALL be visible in light and in dark mode without making text on it harder to read, and SHALL stay whole on a tilted note. A comment slip SHALL match the paper of its todo.

#### Scenario: Polka dots in dark mode
- **WHEN** a user in dark mode looks at a note on polka dot paper
- **THEN** the dots can be seen

#### Scenario: Patterned paper
- **WHEN** a note on a striped, checked, polka dot, diagonal, wave, confetti, grain, starry, heart, linen, leaf or cloud paper shows text
- **THEN** the pattern is light enough that the text stays easy to read

#### Scenario: Kraft and crumpled
- **WHEN** a note is on kraft or crumpled paper in either mode
- **THEN** its text meets the contrast requirement and the texture does not hide it

#### Scenario: Slips
- **WHEN** a todo on striped paper has comments
- **THEN** each comment slip is on striped paper too
