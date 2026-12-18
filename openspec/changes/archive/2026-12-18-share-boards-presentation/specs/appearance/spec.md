# Spec Delta

## ADDED Requirements

### Requirement: Notes blur under the header
The system SHALL blur notes where they scroll under the fixed header, fading out toward its lower edge, so that they do not show through its controls. The blur SHALL NOT be shown while the page is at its top, nor on a board too short to scroll.

#### Scenario: Scrolled
- **WHEN** a user scrolls a long board so that notes pass under the header
- **THEN** those notes are blurred and the header's controls stay clear

#### Scenario: At the top
- **WHEN** a board is shown at its top, or is too short to scroll
- **THEN** nothing is blurred
