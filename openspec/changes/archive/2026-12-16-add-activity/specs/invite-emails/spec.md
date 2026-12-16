# Spec Delta

## MODIFIED Requirements

### Requirement: Invitation content
The email SHALL name the sender and contain the invitation URL, built from the app's configured public address. It MUST NOT contain the todo's title, description, due date or activity.

#### Scenario: Delivered email
- **WHEN** an invitation email for a todo titled "book dentist" is delivered
- **THEN** it shows the sender's name and a working link to the invitation, and the text "book dentist" appears nowhere in it

#### Scenario: Opened by someone else
- **WHEN** a person who does not have the invited, verified address follows the link
- **THEN** the existing invite privacy rules apply and nothing about the todo is shown
