# Tasks

## 1. Board sharing data model

- [x] 1.1 Add migrations for board membership and roles, board invitations, shared-board card placement, and independent order/style options; verify existing boards and personal presentation data remain unchanged and both options default off.
- [x] 1.2 Add typed data access for shared-board records and verify generated database types and focused migration tests pass.

## 2. Access control and invitations

- [x] 2.1 Implement email and reusable-link board invitations, acceptance, revocation, member leave/removal, and role management; verify invitation and role tests cover eligible and ineligible users.
- [x] 2.2 Apply board-derived authorization to card reads, writes, related content, and live updates without creating todo-member rows; verify direct-access fallback, revocation, unchanged status/activity, collaborator visibility, and notification-recipient tests.
- [x] 2.3 Document board access and invitation behavior in the project's user-facing help; verify the documented flows match the implementation.

## 3. Shared board collection

- [x] 3.1 Load shared boards and their common card collection without exposing personal boards or placements; verify member/non-member access tests.
- [x] 3.2 Implement adding new and existing accessible cards, including the access-expansion warning and confirmation, plus card removal and owner-only deletion rules; verify board-card placement and permission tests.
- [x] 3.3 Add focused UI tests and update help for adding, removing, and also placing shared-board cards on personal boards; verify the new tests pass.

## 4. Board management interface

- [x] 4.1 Add board member and admin controls for email invitations, reusable links, member removal, role changes, board settings, and board deletion; verify role and management UI tests.
- [x] 4.2 Add separate order-sharing and styling-sharing controls, visible to owners/admins and defaulting off; verify each option can be toggled independently and document the controls.

## 5. Shared board ordering

- [x] 5.1 Implement shared pins and manual order with publisher-state initialization, member edits, and restoration of preserved personal settings when disabled; keep sort choice personal and verify shared and personal ordering tests.
- [x] 5.2 Verify filters remain personal and update ordering help; run focused drag, sort, and pin UI tests.

## 6. Shared card styling

- [x] 6.1 Implement board-scoped shared frames and sizes with publisher-state initialization, member edits, and restoration of personal settings when disabled; verify frame/size authorization and persistence tests.
- [x] 6.2 Verify card color and paper behavior remains unchanged and document shared styling; run focused frame and size UI tests.

## 7. Integration verification

- [x] 7.1 Run the relevant database, unit, and browser suites for invitation acceptance, shared access, removal, dual placement, role checks, shared settings, and personal-state restoration; resolve regressions without changing unrelated behavior.
- [x] 7.2 Run OpenSpec validation for `share-boards` and verify every stated requirement has matching implementation and test coverage before archive.
