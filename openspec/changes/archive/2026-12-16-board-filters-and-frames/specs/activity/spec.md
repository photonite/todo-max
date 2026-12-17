# Spec Delta

## ADDED Requirements

### Requirement: Comments only
When a todo has both comments and other activity, its screen SHALL offer showing all activity or only the comments. All is the default.

#### Scenario: Only the conversation
- **WHEN** a user selects comments only on a todo with comments and status changes
- **THEN** only the comments are listed, and selecting all activity brings the rest back
