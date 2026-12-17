# Spec Delta

## ADDED Requirements

### Requirement: One field for sharing and assigning
Where sharing and assigning appear on the same panel, they SHALL share one address field, with an option to assign the todo to the people being invited. Every field for inviting someone in order to assign them SHALL offer the same address suggestions as sharing.

#### Scenario: Invite and assign
- **WHEN** Lena invites Nora from the people panel of "book flights" with "It's for them" ticked
- **THEN** Nora is emailed an invite, and "book flights" is assigned to them once they accept

#### Scenario: Invited without assigning
- **WHEN** Lena invites Nora from that field with "It's for them" unticked
- **THEN** Nora is invited and the todo is not assigned to them

#### Scenario: Suggestions on a subtask
- **WHEN** Lena types part of a remembered or contact address into the assign list of a subtask
- **THEN** the matching addresses are offered, as they are when sharing
