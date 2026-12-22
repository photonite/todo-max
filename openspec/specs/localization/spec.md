# localization Specification

## Purpose
Lets a person use the app in English, Spanish or Arabic, with everything the app writes in their language and the layout following the direction of that language.

## Requirements

### Requirement: Supported languages and fallback
The system SHALL offer English, Spanish and Arabic. English SHALL be the default, and any text missing in another language SHALL be shown in English instead of being blank.

#### Scenario: Missing translation
- **WHEN** a text has no Spanish translation yet and a user's language is Spanish
- **THEN** that text is shown in English

### Requirement: Choosing a language
The system SHALL let a signed-in user choose their language from the account menu and SHALL save the choice on their profile, so that it applies on every device. Before a choice is made, the system SHALL use the language of the browser when it is supported, and English otherwise. Changing the language SHALL take effect without signing out.

#### Scenario: Chosen once, used everywhere
- **WHEN** a user chooses Spanish on one device and signs in on another
- **THEN** the app is in Spanish on both

#### Scenario: First visit
- **WHEN** a user whose browser is set to Arabic opens the app and has not chosen a language
- **THEN** the app is in Arabic

#### Scenario: Unsupported browser language
- **WHEN** a user whose browser is set to French opens the app and has not chosen a language
- **THEN** the app is in English

#### Scenario: Rapid language switching
- **WHEN** a signed-in user switches languages (including rapidly between multiple languages)
- **THEN** the cookie and document language update immediately, the page refreshes in the chosen language without flipping the whole layout for Arabic, and the profile saves in order in the background without reverting to the previous saved language

### Requirement: Everything the app writes is translated
The system SHALL show in the user's language all text it writes: buttons, labels, tooltips, assistive labels, messages, errors, the activity feed and notifications. It SHALL NOT translate what people write, such as titles, descriptions, comments and names.

#### Scenario: A note in another language
- **WHEN** a Spanish user views a note whose title was written in English
- **THEN** the title is unchanged and the text around it is in Spanish

### Requirement: Plurals, dates and numbers follow the language
The system SHALL use the plural rules of the language, and SHALL format dates, times and numbers for it. Arabic SHALL use Western digits.

#### Scenario: Plural forms
- **WHEN** an Arabic user has 1, 2, 5 and 11 comments on a note
- **THEN** each count is written with the correct Arabic plural form

#### Scenario: A due date
- **WHEN** a Spanish user views a note due on 5 January
- **THEN** the date reads in Spanish, for example "5 ene"

### Requirement: Emails in the recipient's language
The system SHALL write each email in the language of the person who receives it, not of the person who caused it, and SHALL use English for someone with no profile language, such as an invited guest. Invitation emails are written in English until the invitee's own language can be read when they are sent.

#### Scenario: A comment notification
- **WHEN** an English user comments on a note shared with a Spanish user
- **THEN** the email to the Spanish user is in Spanish

### Requirement: Right-to-left text
The system SHALL keep the layout of the app the same in every language and SHALL turn only the parts that are read as text when the language is Arabic: the activity of a note, the description with its author, the line with the due date and the people, the attachments, notifications and their notices, and the frames on a note. The document SHALL declare its language.

#### Scenario: Arabic layout
- **WHEN** a user's language is Arabic
- **THEN** the header, the board, the buttons and the menus stay where they are in English, the page is marked as Arabic, and the parts named above read right to left

#### Scenario: A description in another script
- **WHEN** an Arabic user opens a note whose description is written in Latin letters
- **THEN** the description and its author keep the left to right order

### Requirement: Text people write keeps its own direction
The system SHALL show each piece of text a person wrote in its own direction, whatever the direction of the app.

#### Scenario: Arabic note in an English app
- **WHEN** an English user views a note titled in Arabic
- **THEN** the title reads right to left inside the left to right layout

### Requirement: Arabic font
The system SHALL show Arabic text in a font that covers Arabic, in a hand-written style where one is available, and SHALL keep the existing font for Latin text.

#### Scenario: Arabic title
- **WHEN** a note title contains Arabic letters
- **THEN** they are drawn in the Arabic font and are not missing or replaced by a fallback box
