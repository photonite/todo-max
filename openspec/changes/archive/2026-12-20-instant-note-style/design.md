# Design

## Context

`run()` in the note screen wraps each style change in a transition and disables controls while it is pending. The server actions revalidate the whole layout. The tracked routes `todos/[id]/look`, `size` and `frame` and the operation owner (`order` per entity and setting) already exist and are used for board settings.

## Decisions

- Keep a local draft of the look on the note screen: each choice sets the draft key at once and the note renders `draft ?? server value`. A key leaves the draft when the server value matches it or its save fails.
- Send each choice through `OperationOwner.start` with scope `todo-look:<id>` and order `todo:<id>:<setting>`, using the existing routes; this serializes per setting and never reorders.
- Refresh the route once when the scope has no pending saves left, rather than after every click.
- Leave the revalidation in the shared mutations alone; measure first and narrow it later if the refresh is still slow.
- The new-note form is unchanged: it saves on submit.

## Risks

A draft that never matches the server value (for example a shared-board size) would stay in place, so it is dropped when the scope settles and the refreshed value arrives.
