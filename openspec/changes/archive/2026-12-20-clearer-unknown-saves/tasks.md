## 1. Operations

- [x] 1.1 Add `repeatable` to `OperationOwner.start`, keep the send function for such operations, and add `repeat(id)` with the existing ordering and account rules
- [x] 1.2 Mark the safe operations repeatable: delete and leave, board settings and sharing choices, sort and drop-pins, subtask, attachment and comment deletes, invitation withdrawal, link disable
- [x] 1.3 Replace the snapshot-only Retry choice with the general Try again

## 2. Panel

- [x] 2.1 Always show an action for failed and unknown entries: Try again for repeatable ones, Check otherwise, Dismiss on all
- [x] 2.2 Draw the panel as paper notes with icon actions, accessible names and tooltips, usable by keyboard and touch
- [x] 2.3 Write the plain sentence for unknown and failed entries

## 3. Messages and tests

- [x] 3.1 Messages in en/es/ar for Try again, Check, Dismiss and the sentences
- [x] 3.2 Unit tests for `repeat`, repeatable versus not, and the panel actions; e2e for a delayed delete that ends unknown then Try again; probe on desktop and phone; update docs/features.md
