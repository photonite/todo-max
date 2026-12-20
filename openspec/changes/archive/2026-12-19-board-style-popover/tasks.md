# Tasks

## 1. Shared popover and Add Board

- [x] 1.1 Add a shared, accessible board-style trigger and compact native popover around `StyleFields` in `board-flags.tsx`; reuse the note panel layout, `.style-menu`, and outside-dismiss guard pattern, and verify dismissal leaves the containing form open.
- [x] 1.2 Move Add Board's name input and style choices into the heading/shared popover, align its close button there, and match the note title field styling; keep preview and draft state intact and verify dismissal and submitted values in a browser test.
- [x] 1.3 Show the shared emoji picker as a full-width bottom sheet on phones, matching the style popover's rounded top and safe-area treatment while preserving desktop placement; verify the mobile presentation in a browser test.
- [x] 1.4 Use a shared picker component for emoji, dates, styles and board selection that consumes outside interactions and animates entry and exit unless reduced motion is requested; verify dismissal and motion in browser tests.

## 2. Existing board editor

- [x] 2.1 Place the shared style trigger and aligned close button in the board editor heading for managers independently of name-edit mode; retain immediate saves and add a focused browser test that opens styles without renaming, updates the preview, and verifies the choice persists.
- [x] 2.2 Show only the board name in the editor heading and use the shared note-title-style input there when the edit pencil is selected; preserve Enter/blur saves and style access, and verify both save paths in a browser test.
- [x] 2.3 Increase the board-view title's desktop cap to 20rem without changing phone or editor titles; verify the computed maximum at desktop and phone widths in a browser test.

## 3. Integration verification

- [x] 3.1 Run the board-style Playwright test and verify it passes for both Add Board and existing-board flows; run `npx tsc --noEmit` and `npm run lint -- src/app/_components/board-flags.tsx`.
