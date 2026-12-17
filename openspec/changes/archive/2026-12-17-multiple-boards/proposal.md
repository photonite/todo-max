# Proposal

## Why

Everything a person owns or is shared into lands on one board, so work, home and anything else are mixed, and the board only gets longer. People want to keep separate boards and put each todo on the one it belongs to. This is the first step: boards a person keeps for themselves. Shared boards, where a whole project is shared with people at once, come later as their own change and are kept possible by the choices here.

## What Changes

- Each person has boards. Everyone starts with one, "Focus", that cannot be deleted but can be renamed.
- A person can add, rename, recolor, reorder and delete their own boards. Each board has a color, one of the paper colors notes use.
- The open board's name shows in the header, beside the new-note pad. Boards are switched from a panel that comes down under that name when it is hovered: a small cork board per board, with a few of its notes pinned on it and its name under it (on a phone, flags of colored paper along the bottom edge). It goes away again after. With only the default board there is no name and no flags, and the view is as it is today.
- Each board has its own page, `/b/<id>`, so it can be bookmarked, opened again and reached with the browser's back button. The default board stays at `/`.
- A todo is on one board for each person. Owners and people it is shared with can each place it on a different board of their own. A todo shared with someone arrives on their default board.
- A todo moves to another board from its menu. Subtasks stay with their parent.
- Sort and custom order belong to each board. Filters are not remembered, so they clear when the board changes.
- Opening another board crossfades the old board into the new one, and not at all when the device asks for reduced motion.
- Deleting a board moves its todos to the default board and never deletes them.
- Boards are personal: nobody else sees a person's boards or which board a todo is on.

## Capabilities

### New Capabilities
- `boards`: a person's own boards: creating, naming, switching and deleting them, putting todos on them, and what is kept per board.

### Modified Capabilities

## Impact

- New tables for boards and for which board a todo is on for each person, with access rules that make both private to their person. A migration that backfills nothing, since a todo without a row is on the default board.
- Sort preference and custom positions gain a board, with the existing values becoming the default board's.
- The board page, the header, the board panel, the todo menu, the "new todo" action and the links in notification emails.
- A later change for shared boards builds on these tables and does not rewrite them.
