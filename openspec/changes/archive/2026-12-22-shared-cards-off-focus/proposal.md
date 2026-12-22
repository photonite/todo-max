# Proposal

## Why

A todo with no personal placement is shown on its viewer's default board, Focus. A card made on a shared board has only a shared placement, so it also shows up on Focus for every member, creator included, and so does every card shared directly. Focus should hold only what a person put there. Cards that have not been assigned a board need a place of their own, and leaving or deleting a shared board should let people decide what happens to their own cards.

## What Changes

- Focus becomes a special board: the default one, never shared, and a stored choice. A card is on Focus only when its owner or the person has placed it there.
- A new view, Unsorted, shows every card a person can see that is not assigned to any of their boards: cards made on a shared board, cards shared with them directly, and cards whose placement is gone. It is not stored and is not a board the person can edit.
- A card can be on several of a person's boards at once, Focus included. Placing it on any board takes it out of Unsorted, taking it off every board puts it back, and its pin, custom position, frame and size stay the same on every board it is on.
- Existing cards are migrated: cards a person owns or has directly stay on Focus, and cards that only a shared board shows them, or that were made on one, go to Unsorted.
- Leaving a shared board asks what to do with the person's own cards on it: leave them on the board (default), move them to Focus, move them to a personal board (existing or new), or delete them.
- Deleting a shared board asks the same without "leave them", and with "Unsorted" as the default. Other people's cards are never deleted by it.
- Deleting a personal board still keeps its cards: those that were on no other board go to Focus.
- **BREAKING**: cards currently unplaced stop being on Focus when they are only reachable through a shared board, and new direct shares arrive in Unsorted, not on Focus.

## Capabilities

### New Capabilities

### Modified Capabilities
- `boards`: what the default board is, where an unplaced card shows, the Unsorted view, deleting a board, and the choice of what happens to a person's cards when leaving or deleting a shared board.

## Impact

- Database: Focus becomes a stored placement and a card can have several placements, with a backfill; functions that write a placement for new cards, for deleting a personal board, and that take the choice when leaving or deleting a shared board.
- Board page, panel, search and the card page, which treat "no placement" as Focus.
- Placement code, which becomes adding and removing a card on a board, the move menu and dragging, card creation, and the leave and delete flows with their dialogs and form-saves routes.
- Translations for the Unsorted name in every language.
- Specs: `boards`, and the `form-operations` guarantees for the uncertain outcome of leaving or deleting.
