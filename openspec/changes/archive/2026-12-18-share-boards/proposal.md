# Proposal

## Why

People need a shared place to collect and work with cards without separately sharing every todo or forcing the board to replace their personal boards. Board access should also be revocable independently from direct card sharing, while shared presentation remains an explicit choice.

## What Changes

- Allow owners to invite members to named boards by email or reusable invite link; keep the Focus board private.
- Give board members the same card actions as direct todo members for cards on the board, without creating per-card memberships, activity, or notifications.
- Support board roles and card placement/removal rules, with explicit warnings when adding an existing accessible card expands access.
- Add independent board options for sharing manual card order and styling. Both are off by default; sort choice and filters remain personal.
- Preserve per-member personal-board placements alongside shared-board placement.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `boards`: Add named-board membership, invitations, roles, access lifecycle, shared collection behavior, and optional order/style sharing.
- `todo-sharing`: Define board-derived access independently from direct todo membership and its lifecycle.
- `board-ordering`: Support optional shared pins and manual order while keeping sort choice and filters personal.
- `todo-frames`: Allow frame settings to be shared through the board's styling option.
- `note-size`: Allow note size to be shared through the board's styling option.

## Impact

The change affects board membership and invitation flows, board/card authorization and retrieval, todo placement, board settings, and persistence for board membership and shared presentation state. It must preserve existing direct todo-sharing behavior and the private Focus board.
