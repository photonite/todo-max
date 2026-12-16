# recipient-suggestions Specification

## Purpose

Remembers the addresses a user has invited and suggests them in the share form, so repeat sharing with the same people takes a few keystrokes.

## Requirements

### Requirement: Suggest previously invited addresses
When the owner types in the invite address field, the system SHALL suggest addresses they have invited before that contain the typed text, ignoring case, most recently invited first. Choosing a suggestion fills the field. The owner MUST remain able to enter any other address.

#### Scenario: Match inside the address
- **WHEN** a user who has invited `sara.k@work.com` types `work`
- **THEN** `sara.k@work.com` is suggested

#### Scenario: Keyboard selection
- **WHEN** suggestions are open and the user moves to one with the arrow keys and presses Enter
- **THEN** the field is filled with that address and the share is not yet created

#### Scenario: New address
- **WHEN** the user types an address that matches no suggestion
- **THEN** they can invite that address as usual

### Requirement: Remember invited addresses
The system SHALL remember an address when its owner creates an invite for it, including invites created before this capability existed, and SHALL keep it after the share is revoked or the todo is deleted. Addresses that invite matching treats as the same person SHALL appear once.

#### Scenario: Todo deleted
- **WHEN** a user invites `sam@example.com` and later deletes that todo
- **THEN** `sam@example.com` is still suggested

#### Scenario: Existing invites
- **WHEN** this capability is first deployed
- **THEN** users see the addresses from their existing invites as suggestions

#### Scenario: Gmail variants
- **WHEN** a user has invited both `sam.smith@gmail.com` and `samsmith@gmail.com`
- **THEN** one suggestion is shown, spelled as most recently typed

### Requirement: Suggestions are private
Remembered addresses MUST be readable and removable only by the user who invited them. This MUST hold for direct requests to the backend as well as through the UI.

#### Scenario: Another user
- **WHEN** user B requests or tries to remove the addresses user A has invited
- **THEN** nothing is returned or changed

#### Scenario: Being invited
- **WHEN** user A invites user B
- **THEN** A's address is not added to B's suggestions

### Requirement: Remove a suggestion
The system SHALL let a user remove an address from their suggestions. Removing it MUST NOT affect any share.

#### Scenario: Remove a typo
- **WHEN** a user removes `sma@example.com` from their suggestions
- **THEN** it is no longer suggested, and any share with that address is unchanged

#### Scenario: Invited again
- **WHEN** the user later creates a new invite for a removed address
- **THEN** it is suggested again
