# appearance Specification

## Purpose

Lets people choose how Papelito looks on their device and keeps the interface comfortable and self-explanatory, including for people who avoid motion or use a keyboard.

## Requirements

### Requirement: Color mode
The system SHALL offer System, Light and Dark color modes, default to System, and remember the choice on the device. Every screen, including the public ones, SHALL follow it.

#### Scenario: Following the device
- **WHEN** the mode is System and the device switches to dark
- **THEN** the app is shown in dark colors

#### Scenario: Overriding the device
- **WHEN** a user on a light device chooses Dark
- **THEN** the app is shown in dark colors, and still is after a reload

#### Scenario: No flash
- **WHEN** a user who chose Dark loads any page
- **THEN** the page is dark from its first painted frame

#### Scenario: Storage unavailable
- **WHEN** the browser does not allow the choice to be stored
- **THEN** the app works and follows the device

### Requirement: Reduced motion
The system SHALL NOT animate movement, rotation or scaling when the device asks for reduced motion. Every action MUST remain available and give the same result without animation.

#### Scenario: Completing with reduced motion
- **WHEN** a user who prefers reduced motion marks a todo done
- **THEN** it is marked done and Undo is offered, with no sliding animation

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

### Requirement: Readable in both modes
Text on every note color and paper SHALL meet a contrast ratio of at least 4.5:1 against its background, in light and in dark mode.

#### Scenario: Any note
- **WHEN** a note of any color and paper is shown in either mode
- **THEN** its title, description and details meet the contrast ratio

### Requirement: Notes in dark mode
In dark mode a note SHALL keep its color as a deeper version of the same hue that still looks like that color, not a greyed or dusty one, with dark text and icons on it that meet the contrast requirement. The page around the notes SHALL be dark.

#### Scenario: A yellow note at night
- **WHEN** a user in dark mode looks at a yellow note
- **THEN** it is recognisably yellow paper with dark writing on it

#### Scenario: Icons on a note
- **WHEN** a note with a due date, comments and subtasks is shown in dark mode
- **THEN** its icons and checkboxes are as legible as in light mode

#### Scenario: Orange and green at night
- **WHEN** a user in dark mode looks at an orange note and a green one
- **THEN** they read as orange and green, not as tan and grey, and each is clearly distinct from the other notes

### Requirement: Board background
The board SHALL have a subtle patterned background in both modes. The pattern MUST NOT reduce the legibility of any text shown directly on it.

#### Scenario: Both modes
- **WHEN** a user opens their board in light or in dark mode
- **THEN** a faint dot grid is visible behind the notes and the header's text is as legible as before

### Requirement: Profile menu
The profile menu SHALL show the user's photo, name and email address, a choice between System, Light and Dark as icons, and a way to sign out. It SHALL open as a sheet from the bottom on a small screen and next to its control otherwise.

#### Scenario: Choosing a mode
- **WHEN** a user opens the menu and selects the moon
- **THEN** the app turns dark, and the moon is shown and announced as the selected mode

#### Scenario: On a phone
- **WHEN** a user opens the menu at 375 pixels wide
- **THEN** it opens from the bottom of the screen and Escape or a tap outside closes it

### Requirement: Footer
Pages with a footer SHALL show it across the full width of the window under a top border, with the privacy link on the left and, on the right, who built the app with links to their GitHub and LinkedIn profiles.

#### Scenario: The board
- **WHEN** a user scrolls to the bottom of their board
- **THEN** the footer spans the window and shows "Built by Alaa Saleh" with GitHub and LinkedIn links

### Requirement: Papers are crisp and visible
Every paper's lines, dots, margin and texture SHALL be visible in light and in dark mode without making text on it harder to read, and SHALL stay whole on a tilted note. A comment slip SHALL match the paper of its todo.

#### Scenario: Polka dots in dark mode
- **WHEN** a user in dark mode looks at a note on polka dot paper
- **THEN** the dots can be seen

#### Scenario: Patterned paper
- **WHEN** a note on a striped, checked, polka dot, diagonal, wave, confetti, grain, starry, heart, linen, leaf or cloud paper shows text
- **THEN** the pattern is light enough that the text stays easy to read

#### Scenario: Kraft and crumpled
- **WHEN** a note is on kraft or crumpled paper in either mode
- **THEN** its text meets the contrast requirement and the texture does not hide it

#### Scenario: Slips
- **WHEN** a todo on striped paper has comments
- **THEN** each comment slip is on striped paper too

### Requirement: Notes blur under the header
The system SHALL blur notes where they scroll under the fixed header, fading out toward its lower edge, so that they do not show through its controls. The blur SHALL NOT be shown while the page is at its top, nor on a board too short to scroll.

#### Scenario: Scrolled
- **WHEN** a user scrolls a long board so that notes pass under the header
- **THEN** those notes are blurred and the header's controls stay clear

#### Scenario: At the top
- **WHEN** a board is shown at its top, or is too short to scroll
- **THEN** nothing is blurred
