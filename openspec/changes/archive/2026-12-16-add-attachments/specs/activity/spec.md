# Spec Delta

## ADDED Requirements

### Requirement: Attachments are recorded
The system SHALL record in a todo's activity who attached and who removed an attachment. An attach entry SHALL show the name while the attachment exists. Once it is removed, the name MUST NOT remain in the activity.

#### Scenario: Attached
- **WHEN** Sam attaches "Budget 2027"
- **THEN** the activity says Sam attached "Budget 2027"

#### Scenario: Removed
- **WHEN** Alaa removes it
- **THEN** the activity says Sam attached a file and Alaa removed an attachment, and "Budget 2027" appears in neither
