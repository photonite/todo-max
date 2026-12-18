## MODIFIED Requirements

### Requirement: No way back while editing
While a todo or subtask is being edited, its screen SHALL show only the form being edited: no back control and nothing else of the todo (its people, attachments, subtasks, comments, activity, or its style, move and delete controls). Saving or cancelling brings everything back, and what was half typed in a hidden part (a comment, a subtask) SHALL be kept.

#### Scenario: Editing
- **WHEN** a user selects Edit on a todo
- **THEN** the back control and everything else of the todo are hidden until the edit is saved or cancelled

#### Scenario: A draft in a hidden part
- **WHEN** a user has half typed a comment, selects Edit, and then cancels
- **THEN** the comment is still there as it was
