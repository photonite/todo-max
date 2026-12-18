# email-design Specification

## Purpose
Defines how the emails Papelito sends look and degrade, so that they read as part of the app in ordinary mail clients.

## Requirements

### Requirement: Emails look like the todo
Every email SHALL present its todo as a sticky note with its title. Notification emails SHALL use the todo's color; the invitation SHALL use the default color. The layout SHALL be readable on a 320px-wide screen without horizontal scrolling and MUST NOT depend on web fonts, scripts or external stylesheets.

#### Scenario: A blue todo
- **WHEN** an email about a blue todo is delivered
- **THEN** its note is blue

#### Scenario: On a phone
- **WHEN** an email with a long title and description is viewed 320px wide
- **THEN** the text wraps and nothing scrolls sideways

### Requirement: Illustrations
The invitation, assignment, completion and subtask completion emails SHALL show a hand-drawn illustration. Other emails SHALL NOT. Illustrations SHALL be carried in the message itself and MUST NOT be loaded from a server. An email MUST remain understandable with its images hidden.

#### Scenario: Assignment
- **WHEN** Mia is emailed that Alice gave her a todo
- **THEN** the email shows an illustration without requesting anything from the network

#### Scenario: Comments
- **WHEN** Lena is emailed about new comments
- **THEN** the email has no illustration

#### Scenario: Images off
- **WHEN** a client does not show images
- **THEN** what happened, the todo's title and the actions are still shown as text

### Requirement: User text is inert
Names, titles, descriptions, subtask titles and comment text MUST appear in emails as text and MUST NOT be interpreted as markup. Web addresses in them MUST NOT be rendered as links by the email.

#### Scenario: Markup in a title
- **WHEN** a todo is titled `<a href="https://evil.test">click</a>`
- **THEN** the email shows those characters and contains no link to evil.test

### Requirement: Plain-text version
Every email SHALL include a plain-text part with the same information and the same action links.

#### Scenario: Text-only client
- **WHEN** a comment email is read as plain text
- **THEN** it shows who commented, the todo's title, the comment text and the Reply link
