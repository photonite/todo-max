# Proposal

## Why

Putting a card on another board means opening the card first, and nothing acts on several cards at once, so sorting Unsorted or reorganizing a board after an import takes one trip per card. A select mode on the board, with an action bar, lets a person move, add, take off and delete many cards straight from the board view.

## What Changes

- A select toggle in the board header turns on select mode; Shift- or Cmd-click on a note also starts it on desktop. In select mode a tap on a note selects or unselects it instead of opening it, and dragging is off.
- An action bar shows the number selected, select-all-visible, and four actions: Move to a board, Add to a board, Take off this board, and Delete/Leave. The bar uses glyphs with labels and tooltips, not visible text.
- On Unsorted, Move and Add become one Add, and Take off is not offered.
- Delete/Leave acts on each card by the person's role: their own cards are deleted, other people's are left.
- A single in-place confirmation serves the bar. Delete always opens it. Move, Add and Take off open it only when some selected cards cannot be acted on, and it then also warns which cards will be skipped and why. Its button states how many cards will be acted on. When none can be acted on, it shows the warning without an action.
- After an action, a toast says what was done and what was skipped, and one Undo reverts the whole batch.
- Select mode ends on Escape, on the toggle, after an action, or on switching boards. The selection is not carried to another board.
- A new server operation places many cards in one request, checks each card's permission and reports which cards it acted on and which it skipped.

Out of scope: drag-to-board (the existing `boards` requirement "A note can be dragged onto a board", not yet built), a "Move to" button on a single note, and other batch actions such as done, pin, frame, size or assign.

## Capabilities

### New Capabilities
- `card-selection`: selecting several cards on a board and acting on them together: entering and leaving select mode, the action bar and its actions, the confirmation with its warnings, partial results and the batch Undo.

### Modified Capabilities
<!-- None: placing, deleting and leaving keep their existing rules in `boards` and `todos`; this change adds a way to apply them to many cards at once. -->

## Impact

- Board view: `src/app/_components/bricks.tsx` (tap and drag in select mode), `src/app/_components/todo-row.tsx` (selected state), the board header, and a new action bar with its confirmation.
- Board pickers reuse the card screen's board `Picker` from `src/app/_components/todo-screen.tsx`, including adding a new board.
- Deletion reuses `BoardDeletionProvider` (`src/app/_components/board-deletion.tsx`) and its `UNDO_MS` window, for many cards with one toast.
- Server: a new batch placement RPC in `supabase/` beside `place_todo`, a form-save route under `src/app/api/form-saves/`, and its client in `src/lib/form-operations/`.
- Messages: new strings in every locale under `messages/`; in Spanish, cards are "papelitos".
