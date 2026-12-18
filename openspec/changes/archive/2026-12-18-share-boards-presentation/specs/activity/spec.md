# Spec Delta

## ADDED Requirements

### Requirement: Shared pinning is recorded
The system SHALL record in a card's activity when a member pins or unpins it for everyone on a shared board with shared ordering enabled, saying who did it, and SHALL record it once per change. Pinning on a person's own board, which only they see, SHALL NOT be recorded.

#### Scenario: Pinned for everyone
- **WHEN** Sam pins a card on a shared board with shared ordering enabled
- **THEN** its activity says "Sam pinned this card", and Sam sees "You pinned this card"

#### Scenario: Unchanged
- **WHEN** Sam pins a card that is already pinned for everyone
- **THEN** no entry is added

#### Scenario: A personal pin
- **WHEN** Lena pins a card on her own board
- **THEN** nothing is added to its activity
