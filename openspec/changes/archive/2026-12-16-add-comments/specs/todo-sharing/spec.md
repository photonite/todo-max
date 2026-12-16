# Spec Delta

## MODIFIED Requirements

### Requirement: Activity warning before sharing
When a todo has comments, or its activity contains earlier text from a description edit or a rename, the system SHALL tell the owner, before they invite anyone or create a link, that people who join will be able to see the comments and activity, including text that was since changed. No warning is shown for a todo with neither.

#### Scenario: Todo with history
- **WHEN** the owner opens sharing for a todo whose description or title has been changed
- **THEN** it warns that people who join will see the activity, including text that was changed or deleted

#### Scenario: Todo with comments
- **WHEN** the owner opens sharing for a todo that has a comment and has never been edited
- **THEN** it warns that people who join will see the earlier comments

#### Scenario: Todo without history
- **WHEN** the owner opens sharing for a todo with no comments, whose description and title have never been changed
- **THEN** no warning is shown
