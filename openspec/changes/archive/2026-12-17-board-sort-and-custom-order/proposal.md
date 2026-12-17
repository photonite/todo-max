# Proposal

## Why

The board is always ordered newest first, with pinned notes on top. People with many notes cannot bring up what is due soon, find a note by name, or arrange the board the way they think about it.

## What Changes

- A sort menu next to the filters: newest, oldest, due date, title and custom.
- Custom order: the person drags notes to arrange them. The arrangement is saved in the database for that person and is kept when they switch to another sort and back. While dragging, the other notes make room live and the dragged note leaves a shadow where it will land.
- Pinned notes always stay before unpinned ones, in every sort and in custom order. A drag cannot cross that line.
- The chosen sort is remembered per person.
- A new `todo_positions` table (one row per person and note), with row level security so a person reads and writes only their own.
- A setting, as its own button left of Sort (inside the sort menu on a phone), for dropping across the pinned line: not allowed (the default), or pins and unpins the note, with a banner while dragging and a message with Undo.
- Dragging works with the mouse, by long press on a touch screen and with the keyboard.

## Capabilities

### New Capabilities
- `board-ordering`: how the board is sorted, the custom order a person arranges by dragging, and where pinned notes sit.

### Modified Capabilities
<!-- None. Newest first with pinned on top stays the default, so the existing board requirements still hold. -->

## Impact

- `src/lib/todos/order.ts` (sorting), the board layout in `src/app/(app)/layout.tsx`, `sort-menu.tsx` (the sort menu and the pin setting), `bricks.tsx` (dragging).
- A migration for `todo_positions` and a per-person sort preference, with pgTAP tests.
- A drag and drop library (dnd-kit).
