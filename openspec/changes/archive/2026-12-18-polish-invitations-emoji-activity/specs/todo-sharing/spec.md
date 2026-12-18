## MODIFIED Requirements

### Requirement: Member visibility
The owner and members of a todo SHALL see the names of everyone currently involved in it. A member MUST NOT see other members' email addresses, or the todo's pending or declined invites. The owner MAY see the name and photo of an invitee whose verified account is uniquely matched to that todo's invitation.

#### Scenario: Members see each other
- **WHEN** Sam and Mia are members of the same todo
- **THEN** each sees the other's name and the owner's name

#### Scenario: Pending invites are the owner's
- **WHEN** a member requests the todo's invites, through the UI or directly
- **THEN** no invited address is returned

#### Scenario: No longer connected
- **WHEN** two people stop sharing any todo
- **THEN** neither can read the other's profile, except for the inviting owner's uniquely matched invitee lookup

#### Scenario: Owner sees a uniquely verified invitee
- **WHEN** the owner requests the identity of an invitee and exactly one verified account matches the invited address
- **THEN** the owner can see that account's name and photo for that invitation

#### Scenario: Ambiguous or unverified invitee
- **WHEN** no verified account or more than one verified account matches an invited address
- **THEN** the invitee's profile is not returned

#### Scenario: Member requests invitee identities
- **WHEN** a member or outsider requests invitee identities directly
- **THEN** no pending or declined invitee identity is returned

### Requirement: Profile photos
The system SHALL show the people on a todo with their Google profile photo, and with colored initials when they have none or it cannot be loaded. A photo SHALL be visible only to people who can already see that person's name, and MUST only be loaded from Google's profile image host.

#### Scenario: Member with a photo
- **WHEN** Alice opens a todo that Sam is a member of and Sam has a Google photo
- **THEN** she sees Sam's photo among the people on the todo, named Sam

#### Scenario: No photo
- **WHEN** a person has no photo, or their photo fails to load
- **THEN** their initials are shown in its place

#### Scenario: Photo address on another host
- **WHEN** a user sets their account's photo address to a server that is not Google's profile image host
- **THEN** it is not stored as their photo and nobody's browser requests it

#### Scenario: Not connected
- **WHEN** a user who shares no todo with Sam requests Sam's profile
- **THEN** neither Sam's name nor Sam's photo is returned, except through the inviting owner's uniquely matched invitee lookup

#### Scenario: Before joining
- **WHEN** someone views an invite link they have not accepted
- **THEN** no profile photos are shown
