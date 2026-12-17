# Tasks

## 1. Filters

- [x] 1.1 Pure functions for a note's filter facts and for matching a selection; verify with unit tests including assignment on a nested subtask, nobody, and combinations
- [x] 1.2 Filter bar in the header with status counts, owner and assignee photos, clear and the nothing-matches state; verify in a browser run at desktop with two users
- [x] 1.3 Single filter control on a phone, and selection kept for the tab; verify in the browser at 375px, after opening a todo and going back, and after a reload
- [x] 1.4 Creating a todo clears the filters, and signing out forgets them; verify both in the browser

## 2. Frames

- [x] 2.1 Migration: `todo_frames` with RLS; verify with pgTAP for owner, member, someone invited to a subtask, an outsider, reading another person's frame, an invalid value and cascade on deletion
- [x] 2.2 Frame in the todo view model and a server action to set or clear it; verify with unit tests
- [x] 2.3 The seven frames drawn on notes and on the todo screen, named for assistive technology; verify in light and dark screenshots with a long title
- [x] 2.4 🎨 popover with color, paper and frame, frames only for non-owners; verify in a browser run as owner and as member, that the other person sees no frame, and that it fits at 375px

## 3. Integration

- [x] 3.1 Back up the local database and apply the migration; verify existing data is unchanged
- [x] 3.2 Run lint, type check, unit tests, database tests, the build and all browser suites once at the end, updating assertions on the old swatch row; verify all pass

## 4. Note size

- [x] 4.1 `todo_sizes` with the same RLS as frames; verify with pgTAP
- [x] 4.2 Small, normal and large in the style popover: small shows only the title, large spans two columns; verify in the browser, including that the other person's board is unaffected

## 5. Added while building

- [x] 5.1 Done notes hidden by default, shown by the done filter; no Done section
- [x] 5.2 Masonry layout for the board
- [x] 5.3 Frame chosen while creating; seven more frames
- [x] 5.4 Comments-only view of a todo's activity
