## Purpose

Defines the product's name, wordmark and mark, and where they appear, so the app presents one identity to visitors, members and people who receive its emails.

## ADDED Requirements

### Requirement: One product name
The system SHALL present the product as "Papelito" on every user-facing surface and in every language, and SHALL read the name from one place so that renaming it does not require editing individual messages, pages or emails.

#### Scenario: Browser tab and sign-in page
- **WHEN** a visitor opens the sign-in page
- **THEN** the tab title and the page heading read "Papelito"

#### Scenario: Another language
- **WHEN** the interface is in Spanish or Arabic
- **THEN** the name is still "Papelito", written in Latin script, and the text around it is translated

#### Scenario: Name changed in one place
- **WHEN** the name is changed in its single source
- **THEN** the tab title, headings, footer, privacy page title, invitation pages and emails show the new name

### Requirement: Mark without a checklist symbol
The system SHALL use a mark that is a sticky note and SHALL NOT include a checkmark, for browser tabs, home-screen shortcuts, the wordmark and emails.

#### Scenario: Browser tab
- **WHEN** a visitor opens any page
- **THEN** the tab shows the note mark with no checkmark

### Requirement: Invitation pages carry the brand
The pages opened from invitation links (`/s/[token]` and `/board-invite/[token]`) SHALL show the product name and mark and say in one line what the product is, before asking the visitor to sign in or respond.

#### Scenario: Signed-out invitee
- **WHEN** a visitor opens an invitation link without a session
- **THEN** the page shows the name, the mark and a short description, then the invitation and the sign-in action

#### Scenario: Old links keep working
- **WHEN** someone opens an invitation link that was emailed before the rename
- **THEN** the invitation opens normally and shows the new name

### Requirement: Emails carry the brand
Every email the system sends SHALL show the mark, attached to the message as an inline image, beside the product name as its wordmark in text, so the header reads if the image is blocked. It SHALL use the name as the sender name and in its subject and footer text, in the recipient's language.

#### Scenario: Invitation email
- **WHEN** Sam invites Lena to a board
- **THEN** the subject reads "Sam invited you to a board on Papelito" in English, and the email's wordmark and footer say "Papelito"

#### Scenario: Attached illustrations
- **WHEN** an email includes an illustration
- **THEN** it is attached under an identifier that no longer contains the old name
