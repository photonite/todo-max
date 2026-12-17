# Spec Delta

## ADDED Requirements

### Requirement: Attachment notifications
When something is attached to a todo or subtask, the system SHALL give everyone on it except the person who attached it an in-app notification naming that person and the todo. The notification MUST NOT contain the attachment's name or address. No email is scheduled, and removing an attachment notifies nobody.

#### Scenario: Attached
- **WHEN** Sam attaches "Budget 2027" to a todo owned by Alice with members Sam and Mia
- **THEN** Alice and Mia are each notified that Sam attached a file to the todo, without the file's name, and no email is scheduled

#### Scenario: Removed
- **WHEN** Sam removes it
- **THEN** nobody is notified
