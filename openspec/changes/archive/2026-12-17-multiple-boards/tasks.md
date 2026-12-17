# Tasks

## 1. Database

- [x] 1.1 Add the `boards` table with its color, limits and row-level security for the owner only
- [x] 1.2 Add the `todo_boards` table with row-level security, cascades and the check that the todo is visible to the person
- [x] 1.3 Keep each board's sort on the board and the default board's name, color and sort on the person's preferences
- [x] 1.4 Database tests for access, limits, name uniqueness, cascades and the migration of existing rows

## 2. Reading a board

- [x] 2.1 Add the `/b/<id>` route, share the board page with `/`, and redirect to `/` when the id is not the person's
- [x] 2.2 Show only the todos on that board, with subtasks on their parent's board and shared todos on the default board until placed
- [x] 2.3 Apply the board's own sort and custom order

## 3. Managing and switching

- [x] 3.1 Add the page flags, with a name on each, out of sight until the name in the header is hovered (a strip along the bottom on a phone), and none when there is one board
- [x] 3.2 Show the open board's name in the header (and on a bottom tab on a phone), bring the strip out from it, and open boards 1 to 9 with the number keys
- [x] 3.3 Crossfade from one board to the next, and keep the flags in the layout so they are not rebuilt
- [x] 3.4 Add (from the "+" flag), rename, recolor, reorder and delete boards (from the current flag's menu), choosing a new board's color automatically, with the default board renamable but not deletable and delete asking to confirm
- [x] 3.5 Make sure filters are cleared when the board changes by navigation
- [x] 3.6 Add new todos to the board in view

## 4. Moving todos

- [x] 4.1 Move a todo from its menu
- [x] 4.2 Return from a linked todo to the board it is on for the person

## 5. Words and checks

- [x] 5.1 Add the English, Spanish and Arabic text, including errors for name rules and limits
- [x] 5.2 Browser tests for switching, moving, per-board sort, deleting and the default board
- [x] 5.3 Run the existing checks and the board and ordering suites
- [x] 5.4 Run `openspec validate multiple-boards --strict`
