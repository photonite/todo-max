# Design

## Context

See proposal.md (Why) and `specs/card-selection/spec.md` for the behavior.

Today a card is placed one at a time, from its own screen: `placeOn` in `todo-screen.tsx` posts `/api/form-saves/todos/[id]/board` with `from`/`to`, which calls the `place_todo` RPC for personal places (`todo_focus`, `todo_boards`). Shared boards keep cards in their own collection through `add_board_card` / `remove_board_card` (`/api/form-saves/boards/[id]/cards/add|remove`). The board grid (`bricks.tsx`) is a dnd-kit sortable that only reorders within one board. Deleting from the board is deferred client-side in `BoardDeletionProvider` (`board-deletion.tsx`): the card is hidden, Undo is offered for `UNDO_MS`, and the server hears of it only when the window ends or the page is put away. Leaving goes at once.

## Goals / Non-Goals

**Goals:**
- One request per batch placement, with a result for each card.
- Reuse the existing placement rules, deletion window and board picker rather than adding parallel versions.

**Non-Goals:**
- No batch delete on the server: deletion stays deferred and per card, as today.
- No change to how a single card is placed from its screen.

## Decisions

### 1. Selection state lives above the grid, in a provider
A `BoardSelectionProvider` beside `BoardDeletionProvider` holds `selecting` and a set of selected ids, keyed to the board in view, and is reset when the board changes. The header toggle, `todo-row`, `bricks` and the action bar read it.
*Alternative:* state inside `bricks.tsx`. Rejected because the header toggle and the bar sit outside the grid.

### 2. Select mode turns the grid inert, not a second grid
In select mode `bricks` passes no sensors to `DndContext` (no drag), and `todo-row` renders the note as a toggle button (`aria-pressed`) in place of its `Link`, hiding the pin, checkbox and delete controls. Modifier-click on the `Link` calls `preventDefault` and starts select mode.
*Alternative:* a separate list view for selecting. Rejected because people lose their place, and the board layout is what they are sorting by.

### 3. One RPC for batch placement: `place_cards`
`place_cards(p_todo_ids uuid[], p_from text, p_to text) returns table (todo_id uuid, outcome text)`, where `outcome` is `done`, `already` or `skipped`. It is `security invoker`, like `place_todo`, so row-level security still decides access. For each card it removes it from `p_from` and adds it to `p_to`, using the personal tables for `focus` or a personal board and the shared-board collection for a shared board. Each card is attempted in its own `begin … exception` block, so one disallowed card is reported as `skipped` while the others go ahead in the same transaction. The route caps the batch (200 ids) and validates every id and place, as the single-card route does.
*Alternatives:* n calls to `place_todo` through the save queue, which can fail halfway and gives no single result to undo; or making the existing routes accept arrays, which mixes two contracts in one endpoint.

### 4. The warning is computed on the client, the server stays the authority
Before acting, the bar counts the cards it expects to skip from data it already has: each card's `role` and the viewer's role on the shared board. That drives the confirmation (spec: "One confirmation, with warnings"). The server's `outcome` list is what the toast reports, so a stale client can only under-promise.

### 5. Undo is the inverse call with only the changed cards
Undo of Move/Add/Take off sends `place_cards` again with `from` and `to` swapped and only the ids whose outcome was `done`, so cards that were `already` there or `skipped` are left alone. The cards are shown in their new places at once, as `pendingNotes` does for single saves, and put back if the call fails.

### 6. Batch delete extends `BoardDeletionProvider`
Add `removeMany(items)`. It hides every card, shows one toast with one Undo for the owned cards, commits each delete per card when the window ends (or on page hide with `keepalive`, as today), and sends the leaves at once, since a leave has nothing to undo.

### 7. The board picker is shared
Lift the board list from the card screen's `Picker` (personal boards, shared boards, new board) into a component used by both the card screen and the bar. In the bar it picks one target and closes; on the card screen it keeps toggling several, as today. A new board made from Move or Add follows the existing limit of 12 boards.

## Risks / Trade-offs

- [The per-card exception blocks in `place_cards` hide real errors as `skipped`] → Catch only `insufficient_privilege` and row-level-security violations; let other errors fail the whole call, so the client shows the normal save error.
- [A large selection makes the inverse Undo call large] → It is bounded by the same 200-id cap; select all on a board with more cards than that is split into calls of up to 200 cards, in the save queue's order.
- [Live refresh from another member can change a card's permissions between the warning and the call] → The toast reports the server's outcomes, and those are what count.
- [Hiding a card's controls in select mode could confuse touch users] → The toggle glyph stays pressed and the bar is always visible while select mode is on.

## Migration Plan

One additive migration creates `place_cards` and grants it to `authenticated`. There is no data change. Rollback drops the function; the UI falls back to the single-card flows already there.

## Open Questions

- Spanish wording for the bar and the confirmation (cards are "papelitos").
