# Proposal

## Why

A card on a shared board is acted on by every board member, yet its people list shows only its owner and direct members. Anyone looking at the card cannot tell who it is shared with, and cannot assign it to a board member because assigning is limited to the people shown on it.

## What Changes

- The people on a todo include the members of every shared board the todo, or a todo above it, is on, as well as its owner and direct members. They are worked out from the boards as they are now, never stored on the todo.
- Moving a todo off a shared board, or a person leaving or being removed from the board, takes that person off the todo's list. The owner and direct members are unchanged, so they are all there when the todo is no longer on the board.
- A person on a todo only through a board has no remove action on it, as with a person inherited from a parent todo. Someone who is both a direct member and on the board is shown once and stays when the board access ends.
- Anyone shown on a todo can be assigned to it. When a person stops being shown on a todo, their assignment of it is cleared, as it is when a member is removed.
- Nothing else about being on a todo changes: board members are still not notified about the todo, are not its collaborators for notification, email or deletion purposes, and personal boards add no one.
- A note keeps showing its people but is still not assignable.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `todo-sharing`: "Board-derived todo access" now lists board members on the todo (the scenario "Board member is not a todo collaborator" is replaced), and the people shown on a todo come from direct and board membership.
- `assignment`: who can be assigned follows the people shown on the todo, and an assignment is cleared when its person stops being shown.

## Impact

- Database: a function for the people shown on a todo (people on it plus board members through its lineage) used by the overview that feeds the people list and by `assign_todo`; the assignment cleanup in `settle_departure` and new cleanup when a board card is removed or a board member ends. `people_on` is left alone, because notifications, emails, attachments and deletion use it.
- `todo_overview()` returns a new `board_people` column beside `people`. `src/lib/todos/view.ts` keeps it as `boardPeople`, and the people panel shows board members like people inherited from a parent todo (no remove control) but labelled "from the board".
- Realtime: card people already refresh on board membership signals (`board_access_events`).
- pgTAP tests for the list, assignment and cleanup; unit tests for the view; e2e for the people list and assigning on a shared board; one new label, "from the board", in each language.
- No new dependencies.
