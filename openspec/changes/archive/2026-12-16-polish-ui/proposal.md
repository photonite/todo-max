# Proposal

## Why

The layout is right after `restructure-ui`, but the app is unstyled: black on white, system font, checkboxes and outlines. It has no identity, no control over light or dark, and nothing to show someone who hasn't signed in, which Google will also require before verifying the contacts scope.

## What Changes

- The list becomes a board of sticky notes: a grid of colored notes with a slight tilt, handwritten titles, and a pushpin on pinned ones. An open todo is the note lifted off the board, centered on wide screens and full screen on small ones, replacing the side panel.
- Each todo has a color (yellow, pink, blue, green, orange or lilac) and a paper (plain, lined, grid or dotted), picked on the note while creating or editing it. New notes start with a random color on plain paper. On a shared todo the owner picks and everyone sees the same.
- People are shown with their Google profile photo, or colored initials when there isn't one.
- A System / Light / Dark switch in the account menu, remembered on the device.
- Animations for a note being added, opened and completed, off when the device asks for reduced motion. Completing offers Undo, which restores the previous status without notifying anyone of a reopen.
- Tooltips on icon-only controls, helper text for statuses and the invite link, and designed empty states.
- Public pages: the sign-in page explains what todo-max is, a footer, a `/privacy` page, and a sticky-note favicon.

Out of scope: dragging notes to arrange them, custom colors, images or attachments on notes, comments, deploying, and submitting for Google verification.

## Capabilities

### New Capabilities

- `appearance`: color mode, motion preferences, and tooltips on icon-only controls.
- `public-pages`: what a signed-out visitor can read about the app: landing content, privacy policy, footer and site icon.

### Modified Capabilities

- `todos`: board presentation, note color and paper, the lifted note on wide screens, undoing a completion.
- `todo-sharing`: members cannot change a note's look, undo as a permitted status change, profile photos of people on a todo.
- `notifications`: look changes are silent, and an undone completion takes back its notifications.

## Impact

- `src/app/`: restyles most components; new theme switch, avatar, note and toast components, `/privacy` route, icon files.
- Database: one migration adding color and paper to todos, a photo URL to profiles (backfilled from data already stored), and an undo operation for completions.
- External: browsers load profile photos from `lh3.googleusercontent.com`. A handwriting font is added through `next/font`, served from the app itself. No new runtime dependencies.
- README and `.env.example` as needed.
