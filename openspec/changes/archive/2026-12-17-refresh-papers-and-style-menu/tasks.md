# Tasks

## 1. Database and types

- [x] 1.1 Back up the local database and snapshot it, then add a migration widening the paper check to plain, lined, grid, dotted, legal, kraft and crumpled; apply it and confirm nothing else changed
- [x] 1.2 Add a pgTAP test for the new papers and for a rejected value
- [x] 1.3 Add the three papers to `PAPERS`, with small marks for their buttons, and make sure every place that accepts a paper validates against the same list

## 2. Existing papers

- [x] 2.1 Redraw lined, grid and dotted with a shared line token, crisp lines on tilted notes, lines aligned under the text, and dots that show in dark mode; apply the same on comment slips
- [x] 2.2 Screenshot every paper on every color in light and dark and fix any that look uneven

## 3. New papers

- [x] 3.1 Draw legal pad with its margin line and top bar, kraft, and crumpled, on notes and on comment slips
- [x] 3.2 Check text contrast on every color for each new paper in both modes; reduce any texture that fails

## 4. Style menu

- [x] 4.1 Group the style menu with labels for color, paper, size and frame, one selection mark for all groups, and a dark surface in dark mode
- [x] 4.2 Draw the size choices as a small, normal and large note
- [x] 4.3 Give the new-todo form's pickers the same labels and selection mark
- [x] 4.4 Verify the menu and the form fit at 375 pixels without sideways scrolling, with every choice at least 24 by 24 pixels

## 5. Verify

- [x] 5.1 Run lint, tsc, unit tests, the database tests and the browser suites once; adjust any selector that relied on the old picker layout
