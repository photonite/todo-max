# Spec Delta

## MODIFIED Requirements

#### Scenario: Leave during a submitted save
- **WHEN** a user closes a todo while a submitted edit is still saving and there are no unsaved changes
- **THEN** the todo closes without asking, the save continues, its status remains visible, and the draft can be recovered if it fails
