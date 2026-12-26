# Spec Delta

## ADDED Requirements

### Requirement: Occurrence notifications
Marking an occurrence of a shared repeating todo done SHALL notify, and schedule emails, as marking a todo done does, naming the occurrence's date. Undoing it SHALL follow the rules for undone completions. Skipping an occurrence, undoing a skip, and changing or removing a rule SHALL NOT create a notification or an email.

#### Scenario: A member ticks an occurrence
- **WHEN** Sam ticks the 4 March occurrence of "water plants", owned by Lena with Sam and Mia on it
- **THEN** Lena receives an in-app notification naming 4 March and an email is scheduled for Lena, and Mia receives an in-app notification only

#### Scenario: Undone
- **WHEN** Sam undoes that completion before the email is sent
- **THEN** the notifications it created are removed and the email is not sent

#### Scenario: Skipped
- **WHEN** Lena skips an occurrence of a shared series
- **THEN** nobody is notified
