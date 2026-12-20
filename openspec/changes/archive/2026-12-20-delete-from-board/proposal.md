# Proposal

## Why

Removing a note means opening it, finding the bin and confirming, which is slow when tidying a board. A quick delete on the board saves that, but deleting is permanent today, so it must be hard to do by accident and possible to take back.

## What Changes

- A delete action on a note tile on the board (owner only; people who are not the owner see Leave instead, as on the open note).
- Pressing it opens a small confirmation in place, on the tile, with confirm and cancel.
- After confirming, the note disappears at once and a "Deleted · Undo" toast shows for about 6 seconds. Undo brings it back with its comments, subtasks and attachments.
- The delete only runs on the server when the toast expires or the person leaves, so nothing is lost if they undo, and nothing comes back if they close the tab.
- A trash bin is out of scope and left for later.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `todos`: deleting from the board, with confirmation and undo.

## Impact

`src/app/_components/todo-row.tsx` (action and confirm), `bricks.tsx` or a small provider for the pending-delete list and toast (like `completion.tsx`), the existing `deleteTodo` action, messages in en/es/ar, and an e2e. No database change.
