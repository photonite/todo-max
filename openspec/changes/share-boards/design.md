# Design

## Context

See `proposal.md` for motivation and the spec deltas for required behavior. Today, named boards belong to one owner; personal todo placement is keyed by user, and frames, sizes, pins and custom order are personal. Direct todo membership is a separate access and notification mechanism. The Focus board is stored separately from named board records.

## Goals / Non-Goals

**Goals:**
- Keep board membership independent from direct todo membership while applying the established todo-member action rules.
- Represent a shared board as a common card collection that can coexist with each member's personal placement.
- Keep personal presentation state intact while offering opt-in, board-wide ordering and styling.
- Enforce membership and role changes consistently in reads, writes, and live updates.

**Non-Goals:**
- Sharing the Focus board.
- Adding board-derived people to todo collaborator lists or changing direct todo-sharing lifecycle.
- Sharing filters, card color, or card paper through the new styling option.

## Decisions

### Keep board membership and direct todo membership separate

Add a board-membership relation with member/admin roles and board invitation records, rather than representing board members as rows in each card's direct todo membership. Reuse the established signed-in identity and invitation patterns where they fit, but keep board invitations, membership changes and revocation scoped to the board. This prevents a board join from changing card status, activity, direct collaborators or notification recipients.

Board-derived access must be an explicit authorization source alongside ownership and direct todo membership. Centralize that access check and use it for card reads and mutations, related card data, and live subscriptions. When a person leaves or is removed, board-derived access ends; ownership and direct todo membership continue to grant their independent access. Board removal and card deletion remain distinct operations.

Joining a board does not change a card's status. To let a board member start an open todo with no direct members, permit that member to move it directly from `open` to `in_progress`; this does not create direct todo membership.

### Model shared placement separately from personal placement

Keep the existing per-user personal placement mechanism. Add a shared-board-to-card association for cards on a shared board rather than repurposing the personal placement row. This permits a card to remain in the common collection and also appear on each member's personal board, with personal moves affecting only that member's placement.

When a named private board is first shared, warn the owner that its existing cards and their available content will become accessible to members. Only after confirmation, initialize its common collection from the cards currently on that board; cancelling leaves it private and creates no invitation. Preserve the existing personal placement rows.

Adding a card already accessible to a member requires an explicit confirmation in the UI because every board member gains access to the card and its available content. The server must still verify the caller's board membership and access to the card; confirmation is not an authorization substitute.

### Store shared presentation as board-scoped state

Keep existing per-user sort, pin, manual-order, frame and size values as personal state. Add independent board options for shared ordering and shared styling, both disabled for existing and newly shared boards. Store the common order and style separately, scoped to the shared board and card, and use that state only while its option is enabled. Shared ordering covers pins and manual positions; each member chooses their own sort and sees the shared manual order when they select "My order". Shared styling covers frames and size. Filters stay per member, and color and paper continue using their existing shared todo values.

When an owner or admin enables an option, seed its board-scoped state from that person's current effective settings covered by that option. For cards with no personal value, use the existing default. Subsequent changes by any board member update only the common state. Turning an option off makes each member's preserved personal state effective again; it does not overwrite that state with shared edits. Sort choice remains personal throughout.

### Preserve invitation boundaries

Email invitations are address-bound and reusable invite links can be accepted by multiple people until revoked or replaced. Board invitation acceptance grants board access only; it does not accept or create a todo invitation. A removed member must not regain access through a still-active board link. Apply the same rule to both invitation types, while allowing a new email invitation from an owner or admin to restore membership.

### Apply role checks at the board boundary

The owner and admins can manage members and board settings. Owners and admins can promote members or demote other admins; admins can remove cards and delete the board. Any member can add cards. Only a card owner can delete that card directly; deleting a parent also deletes its subtasks, including those owned by others. The owner or an admin can remove any card from the shared collection without deleting it. Keep board deletion from cascading into card deletion.

## Risks / Trade-offs

- **[Board-derived access may be missed by an endpoint or subscription]** → Use one shared authorization rule across server operations, database policies and live access; test direct requests and revoked access, not only UI paths.
- **[Removal may leave cached card data visible]** → Recheck authorization on fetch and live updates, and clear or replace an open card when its last access source ends.
- **[Enabling sharing publishes private presentation choices]** → Make the opt-in board setting explicit, default it off, and seed from the enabling owner's/admin's current view as specified.
- **[Concurrent members may reorder or style the same board]** → Persist shared changes atomically and return the canonical board state to all members.
- **[Existing personal behavior could regress during migration]** → Add board data and policies without rewriting personal placements or presentation values; existing boards remain private and sharing options remain off.

## Migration Plan

1. Add board membership/role and invitation storage, shared-card placement, board sharing-option fields, and board-scoped order/style storage. Backfill no memberships or shared state; existing boards remain private.
2. Deploy authorization and data access that recognize owner, direct todo membership, and board membership independently. Ensure realtime access follows the same checks.
3. Add board invitations, member/role management, shared card placement, and removal flows.
4. Add the independent presentation toggles and shared-state read/write paths, preserving existing personal values.

Rollback by disabling the new board-sharing paths and removing new UI entry points. Do not delete personal placement, frame, size, pin, sort, or custom-order data; they remain the source of each member's view when shared options are off.

## Open Questions

