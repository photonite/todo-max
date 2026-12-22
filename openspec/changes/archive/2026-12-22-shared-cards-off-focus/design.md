# Design

## Context

- A person's placement of a todo is one `todo_boards` row, with the primary key `(user_id, todo_id)`, so a card is on one personal board, and "no row" means the default board, Focus, so a deleted personal board drops its todos there through the foreign key cascade. Focus has no `boards` row, so it cannot be stored as a choice.
- Pins, custom positions, frames and sizes are stored per person and card (`todo_pins`, `todo_positions`, `todo_frames`, `todo_sizes`), not per board.
- A card made on a shared board has a `board_cards` row and nothing in `todo_boards`, so every person who can read it sees it on Focus. A card shared directly also has no row and lands on Focus.
- `board-list.tsx`, `flags.tsx`, `search-data.ts` and the card page pick a card's board with `boardOf(todo, byId, placed)`, which returns `null` (Focus) for an unplaced card.
- Leaving only sets `board_members.ended_at`; the board's `board_cards` stay. `delete_shared_board` deletes the `boards` row and cascades its `board_cards` and the placements that point at it.
- The leave route answers 503 "Save outcome unknown" when the outcome is uncertain, and `form-operations` already says how uncertain outcomes are shown.

## Goals / Non-Goals

**Goals:**
- Focus holds only what was placed there. Every other visible card without a placement is in Unsorted.
- A card whose placement is gone, by leaving, removal, card removal or a deleted shared board, needs no special case to stay reachable.
- Leave and delete apply the person's card choice atomically and can be retried safely.

**Non-Goals:**
- Letting someone else decide what happens to another person's cards.
- Changing who can see a card, or the order and styling of shared boards.
- A stored, editable or shareable Unsorted.
- Undoing a deletion.

## Decisions

**1. A card has any number of placements: board rows, plus a Focus row.**
`todo_boards` keeps `board_id not null`, and its primary key becomes `(user_id, todo_id, board_id)`, so a card can be on several personal boards. Focus is a new table, `todo_focus (user_id, todo_id)`, with the same policies. A card with no row in either table is in Unsorted. Alternatives: a nullable `board_id` with a sentinel in the key, or an expression index. Rejected: a key cannot hold null, and `upsert` cannot target an expression index.
The page reads both tables into one map from card to the list of boards it is on, with null for Focus, and an empty or missing list means Unsorted. One helper does this for the board page, the panel looks, search and the card page.
Pins, positions, frames and sizes stay per person and card, so a card on several boards looks and sorts the same on each. Alternative: per board copies. Rejected for now: it needs four tables to change, and the spec says a card keeps one of each. shortcut: moving a card on one board reorders it on the others; upgrade to per-board positions if people ask.

**2. Unsorted is derived, not stored.**
It is a view over the cards a person can see that have no row. Nothing in `boards` or `board_preferences` is added. Its name comes from the translations in each language, its look is fixed, and it has no editor. It is addressed as `/b/unsorted`, handled before the board id check, and the panel adds it last only when it has cards. It is not counted in the 12-board limit. Alternatives: a stored per-person board row, or a preferences row for its name and style. Rejected: nothing needs to be edited or kept, and a stored board would have to be created for every person and kept in the limit and order logic.

**3. Everything that places a card writes the placement.**
- `create_personal_card` writes a `todo_focus` row for a card made on Focus, or a `todo_boards` row for a card made on a board.
- Placing is adding or removing one placement: `placeTodoMutation(todo, from, to)`, backed by the `place_todo` function. Moving, from the menu, is removing the placement on the board in view and adding the target's, in one call; from Unsorted it only adds.
- `create_board_card` writes nothing, so a card made on a shared board starts in Unsorted.
- A new `delete_board` function adds a Focus row for each of the caller's cards whose only personal board was the one deleted, then deletes it. Cards on other boards keep them.
- Creating a card while Unsorted is in view is treated as creating it on Focus.

**4. Departures need no code of their own.**
With a row-based rule, leaving, removal, an admin removing a card, and the board being deleted already leave the person's own cards with no row, so they are in Unsorted. A placement the person made on Focus or a personal board remains and wins.

**5. One function per leave and delete flow, taking the choice.**
`leave_board` and `delete_shared_board` take the choice (`keep`, `unsorted`, `focus`, `board`, `delete`) and a personal board id. Inside one transaction under the board lock they apply the choice to the caller's own cards on that board, then leave or delete. They are idempotent: repeating a finished call changes nothing. Creating a new board happens first, in the same call, with the same limits and name rules as the existing function.
- `keep` (leave only): the cards stay on the board and, with no row, in Unsorted.
- `unsorted` (delete only): the default, and what the cascade already does.
- `focus` / `board`: write the placement and remove the `board_cards` row.
- `delete`: delete the caller's cards, which cascades to their subtasks, comments and placements.
Other people's cards are never touched. Alternative: separate client calls. Rejected: a failure between them leaves a member out of the board with unplaced cards, and the leave route already reports uncertain outcomes.

**6. The dialog counts before it asks.**
The count of the person's own cards on the board is loaded with the dialog. With none, it is the plain confirmation as today. The delete choice shows the count and a warning about subtasks and comments of other people, and needs a second confirmation.

**7. Existing cards are migrated once.**
The migration changes the key, creates `todo_focus`, and writes Focus rows to keep what was on Focus:
- For each card a person owns or is a direct member of that has no `todo_boards` row, except an owner's card that was made on a shared board, meaning `board_cards.created_at` is within a few seconds of `todos.created_at`.
- Subtasks get no rows; they follow their parent.
Cards a person sees only through a shared board get no row and move to Unsorted. The timestamp test is a heuristic: a card made on Focus and added to a shared board within seconds is treated as made there.

## Risks / Trade-offs

- [Cards disappear from Focus after deploy, and direct shares stop arriving on Focus] → Intended; stated in the proposal and in the release note.
- [The owner heuristic misjudges a card added within seconds] → The card is still on the shared board and in Unsorted, and can be placed on Focus.
- [Every reader of placements must read two tables and expect several boards per card] → One helper, with tests for the board page, panel looks, search and the card page.
- [The move menu assumed one board] → It is a toggle per board (`place_todo`); tests cover a card on two boards. Dragging onto a board is not in the code, so it is left alone.
- [A path that creates a card without a placement now puts it in Unsorted] → List every writer in the tasks and cover each with a test.
- [Deleting cards destroys other people's subtasks and comments] → Count, warning and a second confirmation; it is the existing rule for a card owner deleting a card.
- [The board lock protocol is already delicate] → Take the same lock the leave and removal functions take, in the same order.


## Deviation

- A new board for the leave or delete choice is made by a separate save first (the existing board route), then the choice names it; the leave and delete functions only accept an existing board.
