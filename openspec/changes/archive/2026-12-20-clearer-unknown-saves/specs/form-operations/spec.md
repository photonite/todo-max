# Spec Delta

## ADDED Requirements

### Requirement: Unsure and failed saves always offer a way forward
Every entry in the Save activity panel that is failed or of unknown outcome SHALL offer a way forward and a way to dismiss it. An operation that is safe to repeat SHALL offer Try again, which runs it again as the same operation. Any other operation SHALL offer Check, which refreshes what is shown without repeating it. The actions MUST be icons with accessible names and tooltips, MUST be reachable by keyboard and touch, and the panel MUST be drawn in the app's own paper-note style.

#### Scenario: Safe to repeat
- **WHEN** Lena's delete of "old receipts" gets no answer
- **THEN** its entry says it may have gone through and offers Try again and Dismiss

#### Scenario: Trying again succeeds
- **WHEN** Lena selects Try again and it is saved
- **THEN** the entry goes away and the board shows the result

#### Scenario: Not safe to repeat
- **WHEN** Sam's new comment gets no answer
- **THEN** its entry offers Check and Dismiss and does not offer Try again

#### Scenario: Check
- **WHEN** Sam selects Check
- **THEN** the data on the screen is refreshed so Sam can see whether the comment is there, and the entry stays until Sam dismisses it

#### Scenario: Always dismissible
- **WHEN** an entry is failed or of unknown outcome
- **THEN** Dismiss is available on it

#### Scenario: Plain words
- **WHEN** an entry is of unknown outcome
- **THEN** it says in one plain sentence that no answer came and the change may have gone through
