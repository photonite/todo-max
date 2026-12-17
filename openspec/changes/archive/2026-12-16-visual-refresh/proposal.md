# Proposal

## Why

The board works, but parts of it undercut the paper look or waste space: dark mode turns the notes muddy, the menus and the new-todo button look generic, every card repeats the viewer's own photo, and cards are tall because the checkbox sits on its own row.

## What Changes

- Dark mode keeps each note's color as dimmed pastel paper with dark ink, instead of a dark tint of it.
- The board gets a faint dot grid with a soft vignette as its background.
- The header stays in place while the board scrolls, and the floating new-todo button becomes a pad of sticky notes in it. Its top sheet is the color the next todo will get, and tears off into the form.
- A note's completion control moves beside its title, and a note is only as tall as its content.
- A note shows its owner's photo only when the owner is someone else.
- The notifications menu becomes a paper slip grouped into Today and Earlier, each entry with who, what, the todo and when, and the start of the comment for comment notifications.
- The profile menu becomes a paper slip with name, address, the three color modes as icons, and sign out. Both menus open as bottom sheets on a phone.

Out of scope: filters and frames (see `board-filters-and-frames`), the public pages' layout, and emails.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `appearance`: how notes look in dark mode, the board background and the profile menu.
- `todos`: the new-todo control, note layout, whose photo a note shows, and how an in-progress note is marked.
- `notifications`: how the notification list is presented.

## Impact

- `globals.css`, the app layout header, `new-todo`, `todo-row`, `notifications-bell`, `account-menu`, `theme-switch`.
- The dark copies of the icons in `public/emoji/dark/` become unnecessary where icons sit on paper.
- One extra read of recent comments for the notification list. No schema changes, no new dependencies.
