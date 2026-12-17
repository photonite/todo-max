# Spec Delta

## ADDED Requirements

### Requirement: Notes in dark mode
In dark mode a note SHALL keep its color as a dimmed pastel of the same hue, with dark text and icons on it. The page around the notes SHALL be dark.

#### Scenario: A yellow note at night
- **WHEN** a user in dark mode looks at a yellow note
- **THEN** it is recognisably yellow paper with dark writing on it

#### Scenario: Icons on a note
- **WHEN** a note with a due date, comments and subtasks is shown in dark mode
- **THEN** its icons and checkboxes are as legible as in light mode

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
