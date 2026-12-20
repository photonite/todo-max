# Spec Delta

## ADDED Requirements

### Requirement: Mobile emoji picker presentation
On phones the shared emoji picker SHALL use a full-width bottom-sheet layout with rounded top corners and safe-area padding, matching the board style panel. On larger screens, it SHALL remain positioned relative to its trigger.

#### Scenario: Phone presentation
- **WHEN** a user opens an emoji picker on a 375px phone
- **THEN** the panel spans the viewport width at the bottom, has rounded top corners and respects the safe-area inset, like the board style panel
