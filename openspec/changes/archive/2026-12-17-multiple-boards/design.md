# Design

## Context

A person's board is not stored today: it is every todo they own or are a member of, read through row-level security. Sharing is per todo (`todo_members`) and subtasks inherit from their parent. What is personal already lives in tables keyed by person and todo: `todo_positions` (custom order), `todo_pins`, `todo_frames` and `board_preferences` (sort and whether dropping crosses pins), which has one row per person. Filters are held in the page and never saved. This change adds boards in the same style. Shared boards are a later change, and the tables here are chosen so it can build on them.

## Goals / Non-Goals

**Goals:**
- Personal boards with a default, switching by address, moving todos, and per-board sort and order.
- Nothing changes for what is shared, or for who sees a todo.
- Existing data keeps working with no row to backfill.

**Non-Goals:**
- Sharing a board, or a board owning its todos (the later change).
- Per-board pins or frames. Pins and frames stay as they are.
- Remembering filters.

## Decisions

- **`boards` table**: id, owner, name, color, sort, position, created. Row-level security limits every operation to its owner, and a trigger keeps it to eleven besides the default. The default board is not a row: it is the board with no id, always first, with its name and color kept on `board_preferences`. This keeps "no row means default", as `todo_positions` and `board_preferences` do.
- **`todo_boards` table** (person, todo, board) for which board a todo is on for a person, primary key (person, todo), cascading when the board, the todo or the person is deleted. No row means the default board, so deleting a board is just deleting its rows. Insert and update check that the person can see the todo, as `todo_positions` does.
- **Subtasks have no row.** A subtask is shown on its parent's board, so there is one place to look.
- **Sort is per board, order needs no new key.** A custom board's sort is a column on `boards`, and the default board's stays on `board_preferences`, which also keeps the default board's name and color and the drop-across-pins preference. A todo is on one board for each person, so `todo_positions` (person, todo) already is the order within that board and is left as it is.
- **Each board is a route**, rendered through a parallel route slot in the layout so the board stays mounted under an open todo and keeps its scroll: `/b/<id>`, next to the existing `/t/<id>`, and the default board stays at `/`. Both render the same board page with the board as input, read on the server. The flags (below) are links, so switching is a navigation (prefetched, with working back and forward). An id that is not the person's, or is not a board, redirects to `/`. The id is the board's id, not its name, so renaming never breaks an address.
- **Moving a todo** is a menu item on the note that lists the boards. It writes one `todo_boards` row for the person only. Dropping a note on a flag is left for later, since the flags are always on screen.
- **Boards on a wide screen**: each board is a link drawn as a small framed cork board with up to six of its open notes pinned on it, and its name on a paper label under it, never cut short. They sit in a panel with its own background and drop shadow under the name in the header, which is where the pointer comes to bring it out (hover, focus or touch), and the panel scrolls when there are many. It goes away shortly after the pointer leaves or when a board is chosen. **On a phone** a board is a flag of its color in a strip along the bottom edge that scrolls sideways, brought out by touching the small tab with the name. The touch that brings it out is not also a press. The flags are absent with one board, so a single-board person sees no change.
- **The open board's name is in the header** beside the new-note pad, on a piece of tape in the board's color, and on a phone on a small tab at the bottom, where the header has no room. It is the one thing always in view.
- **The flags live in the layout**, not in the board's page, so they are not rebuilt when the board under them changes. They read which board is open from the address.
- **Opening another board is a crossfade** by React's view transitions, keyed by the board, with nothing animated under reduced motion.
- **Board color** is a column on `boards`, one of the existing paper colors, chosen automatically for a new board (a color not yet used while there are some left) and changeable later. The default board has a color too, in its own row or as a fixed one until renamed or recolored.
- **Keys 1 to 9** open the first nine boards, ignored while typing in a field.
- **Managing boards**: a small "+" flag after the last one adds a board, and the current flag has a small menu for rename, recolor, reorder and delete, so nothing sits on the board view itself. While there is only the default board there are no flags, so the account menu has a field to add the first extra board.
- **Back from a todo** goes to the todo's own board by way of a small context the open todo sets, so a todo opened from a link after a full page load still returns to the right board even though the board under it is the default one until then.
- **A new todo** is written with a row for the board in view, in the same action.
- **Links to a todo** carry no board. The page behind "back" looks up which board the todo is on for the person and goes to its route.
- **Filters clear on navigation**, since a route change remounts the board's filter state, so nothing extra is needed to clear them.
- **Limits** of 12 boards and 40 characters, kept in the database as well as the form.
- **Shared boards later** add an owner kind to `boards` and a members table, and a todo then belongs to a board, not to a person's view of it. The names here do not collide with that.

## Risks / Trade-offs

- Re-keying sort and order touches the tables the board ordering depends on. Migration keeps existing rows as the default board's, and the existing database and browser suites cover ordering.
- Flags on a phone: the strip is along the bottom edge and each flag has a larger hit area than it shows. The look is the part most worth trying early, and it is cheap to change since the flags are one component.
- Flags that are hidden can be missed. The name in the header and the hint tab on a phone are always in view, and touching or hovering them brings the strip out.
- Notifications and emails name todos, not boards, so no wording changes. A link from an email opens the todo and back goes to the right board.
- People with many boards: 12 is a cap that can be raised later.

## Open Questions

- Should a person be able to pin a board as their start page, or does the default board always start? Assumed the default always starts.
- Names or ids in the address? Ids are assumed, so renaming is safe; readable names could be added later as a decoration.
