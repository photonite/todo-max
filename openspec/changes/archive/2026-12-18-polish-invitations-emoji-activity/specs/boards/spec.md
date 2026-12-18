## ADDED Requirements

### Requirement: Respond to a board invitation
The system SHALL let an eligible signed-in recipient join or decline an email invitation to a board. Declining SHALL settle that invitation without granting membership. A visitor to a reusable board link SHALL be able to leave without joining and use the same active link later.

#### Scenario: Decline an email invitation
- **WHEN** the invited account declines an available board invitation
- **THEN** it does not join the board and cannot accept that invitation later

#### Scenario: Another account
- **WHEN** a signed-out visitor or a different account attempts to decline an email invitation
- **THEN** the invitation is unchanged

#### Scenario: Leave a reusable link for now
- **WHEN** an eligible visitor chooses not to join through an active board link
- **THEN** they do not join and they and other eligible visitors can still join through that link later

#### Scenario: Invitation no longer available
- **WHEN** a recipient attempts to respond to a revoked or settled invitation
- **THEN** no membership or invitation state is incorrectly changed
