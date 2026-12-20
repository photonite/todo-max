# Tasks

## 1. Board

- [ ] 1.1 Delete action on the tile for owners, Leave for others, with an in-place confirm (icons, aria-labels, tooltips)
- [ ] 1.2 Pending-deletions provider: hide at once, timer, Undo restores, run `deleteTodo` through the tracked save path when it ends

## 2. Leaving and edge cases

- [ ] 2.1 Flush pending deletions when the page is hidden or closed
- [ ] 2.2 Keep order, counts and subtasks intact while hidden; touch and keyboard reachable

## 3. Text and verification

- [ ] 3.1 Messages in en/es/ar (Deleted, Undo, confirm, cancel)
- [ ] 3.2 Unit tests for the provider; e2e for confirm, cancel, undo, timeout and reload; probe on desktop and phone; update docs/features.md
