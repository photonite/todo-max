# Tasks

## 1. Colors

- [x] 1.1 Dark note tokens with dark ink, paper lines and slips to match; verify every note color and muted text reaches 4.5:1 in both modes with a script, and look at all six colors in a screenshot
- [x] 1.2 Icons legible on dark-mode paper and on the dark page; remove icon variants nothing uses; verify in a dark screenshot of the board and an open todo
- [x] 1.3 Dot grid and vignette background in both modes; verify in light and dark screenshots

## 2. Board

- [x] 2.1 Sticky header with the new-todo pad replacing the floating button; verify in the browser at 375px and desktop, including after scrolling a long list and that the pad is at least 44 by 44
- [x] 2.2 Pad color feeds the form, with the tear-off animation; verify the created todo has the pad's color, and that reduced motion skips the animation
- [x] 2.3 Checkbox beside the title and content-height notes; verify in the browser with a short todo and one with description, subtasks and a due date
- [x] 2.4 Owner photo only for other people's todos; verify on an own and an accepted todo, and update the browser assertions that expect the old photo
- [x] 2.6 Draw the new-todo form as the note being written: taped, takes the chosen color and paper, title focused on open, color and paper as icon rows; verify in browser at desktop and 375px in both modes
- [x] 2.7 Hide the back buttons while a todo is being edited
- [x] 2.8 Footer with a top border and "Built by Alaa Saleh" with GitHub and LinkedIn links on the right; verify at 375px

## 3. Menus

- [x] 3.1 Notifications slip with Today and Earlier, unread dots and relative time; verify grouping with a unit test and the menu in the browser, desktop and as a sheet at 375px
- [x] 3.2 Comment preview in notification entries; verify in the browser for a visible comment, a deleted one and after leaving the todo
- [x] 3.3 Profile slip with name, address, three mode icons and sign out; verify switching modes and signing out in the browser, desktop and 375px

## 4. Integration

- [x] 4.1 Run lint, type check, unit tests, the build and all browser suites once at the end; verify all pass
