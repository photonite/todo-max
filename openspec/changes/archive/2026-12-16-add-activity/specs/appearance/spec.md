# Spec Delta

## MODIFIED Requirements

### Requirement: Tooltips on icon-only controls
Every control shown as an icon alone SHALL have an accessible name, and SHALL show that name as a tooltip once the pointer rests on it and as soon as it receives keyboard focus. Only one tooltip SHALL be shown for a control. It SHALL appear above its control, or below when there is no room above, SHALL stay within the viewport, and SHALL close when its control is activated or Escape is pressed. No information needed to use the app SHALL be available only in a tooltip.

#### Scenario: Hover
- **WHEN** a user rests the pointer on the pushpin control
- **THEN** after a short delay a tooltip says "Pin" or "Unpin"

#### Scenario: Keyboard
- **WHEN** a user moves focus to the notifications control with the keyboard
- **THEN** a tooltip with its name is shown

#### Scenario: Touch
- **WHEN** a user taps an icon-only control on a touch screen
- **THEN** its action runs on the first tap

#### Scenario: Passing over
- **WHEN** a user moves the pointer across a control without stopping
- **THEN** no tooltip appears

#### Scenario: Along a row
- **WHEN** a tooltip is showing and the user moves to the control next to it
- **THEN** the next control's tooltip appears at once

#### Scenario: Dismissed
- **WHEN** a tooltip is showing and the user activates the control or presses Escape
- **THEN** the tooltip closes

#### Scenario: No room above
- **WHEN** a tooltip opens for a control at the top edge of the screen
- **THEN** it appears below the control

#### Scenario: Control appears under the pointer
- **WHEN** the screen changes so that a different control is under a pointer that has not moved
- **THEN** no tooltip appears until the pointer moves
