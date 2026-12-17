# Spec Delta

## MODIFIED Requirements

### Requirement: Member permissions
A member SHALL be able to read the todo, change its status, and edit its title, description and due date. A member MUST NOT change its color, paper or owner, delete the todo, or add or remove other people. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Member edits the description
- **WHEN** a member saves a valid description
- **THEN** the owner and the other members see the new description

#### Scenario: Member changes a protected field
- **WHEN** a member sends a request to change the color or paper
- **THEN** the field is unchanged

#### Scenario: Member deletes
- **WHEN** a member sends a request to delete the todo
- **THEN** the todo still exists

#### Scenario: Member removes someone else
- **WHEN** a member sends a request to remove another member
- **THEN** that person is still a member
