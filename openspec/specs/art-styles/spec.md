# art-styles Specification

## Purpose

Gives every icon, sticker and emoji the app draws one consistent Papelito look, in two styles: line art for the app's chrome and paper art for everything else.

## Requirements

### Requirement: Line art in the chrome
The header bar of the board and search pages, and the profile menu, SHALL draw their icons in the line style: black outlines that follow the text color, including in dark mode. Popovers opened from the header, such as the notifications list, the sort choices and the filters, SHALL show their own content in the paper style.

#### Scenario: Header on the board
- **WHEN** a user looks at the header on their board
- **THEN** the sort, search, filters, notifications and profile controls are drawn in the line style

#### Scenario: Profile menu
- **WHEN** a user opens the profile menu
- **THEN** the System, Light and Dark choices and the sign-out control are drawn in the line style

#### Scenario: Dark mode
- **WHEN** the app is in dark mode
- **THEN** line art in the header is drawn in the light text color and stays clearly visible

#### Scenario: Notifications list
- **WHEN** a user opens the notifications from the header bell
- **THEN** the bell itself is line art, and the emoji and icons inside the list are paper art

### Requirement: Paper art everywhere else
Every icon, sticker, tape, drawn paper and emoji outside the chrome, except the app's logo, SHALL be drawn in the paper style from the Papelito set. This covers notes, the todo screen, the frame and emoji pickers, panels, toasts, the timeline, attachments, the sign-in page and the demo board. Today's art is no longer shown where the set has a drawing.

#### Scenario: Todo screen
- **WHEN** a user opens a todo
- **THEN** its controls, checkbox, timeline icons and emoji are paper art

#### Scenario: Sign-in page
- **WHEN** a visitor opens the sign-in page
- **THEN** the demo board's avatars, stickers and emoji are paper art, and the logo is the app's own mark

### Requirement: Art keeps its meaning and state
Swapping art MUST NOT change what a control does, how it is announced, or the state it shows. A drawing that shows state SHALL show every state. The checkbox shows unchecked and checked. The filter shows off and on. The pin shows pinned and slashed. The theme shows each mode. Each sort shows its own drawing.

#### Scenario: Checkbox
- **WHEN** a user checks a todo
- **THEN** the paper checkbox shows its tick only once checked, and unchecking hides it again

#### Scenario: Filters on
- **WHEN** a filter is active
- **THEN** the filters control shows its filled drawing, and its unfilled drawing when none is

#### Scenario: Announced the same
- **WHEN** a screen reader reaches any icon-only control after the swap
- **THEN** it announces the same label as before, and the drawing itself is not announced

### Requirement: Art keeps its motion
Drawings that move today SHALL keep moving the same way with the new art: the checkbox tick draws in, the hourglass turns while work is pending, the sync stars twinkle, and the mark's smile turns into a plus. Motion SHALL stop when the user asks for reduced motion.

#### Scenario: Pending work
- **WHEN** a save is pending
- **THEN** the new hourglass turns as the old one did

#### Scenario: Mark morph
- **WHEN** the mark is shown with its plus state
- **THEN** the mark's smile turns into a plus and back

#### Scenario: Reduced motion
- **WHEN** reduced motion is requested
- **THEN** none of the new drawings animate
