# Spec Delta

## MODIFIED Requirements

### Requirement: Choosing a language
The system SHALL let a signed-in user choose their language from the account menu and SHALL save the choice on their profile, so that it applies on every device. Before a choice is made, the system SHALL use the language of the browser when it is supported, and English otherwise. Changing the language SHALL take effect without signing out.

#### Scenario: Rapid language switching
- **WHEN** a signed-in user switches languages (including rapidly between multiple languages)
- **THEN** the cookie and document language update immediately, the page refreshes in the chosen language without flipping the whole layout for Arabic, and the profile saves in order in the background without reverting to the previous saved language
