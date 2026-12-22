# Design

## Context

`OperationOwner.start` runs a `send(token)` and ends as succeeded, failed, unknown or account-changed. Unknown means no usable answer came: the request may never have arrived, may have been carried out with the reply lost, or may still be running. The panel shows no action for it, and "Retry choice" exists only for board settings and sharing choices, which rebuild their request from a stored snapshot.

## Decisions

- **Repeat safety is declared by the caller.** `start` takes `repeatable: true`. Only operations that end in the same state however often they run set it: delete and leave, board settings and sharing choices, the sort and drop-pins choices, deleting a subtask, attachment or comment, withdrawing an invitation, and disabling a link. Nothing else is repeatable, so creating things is never repeated by accident.
- **The owner keeps the send function** of a repeatable operation, so `owner.repeat(id)` runs it again as a new attempt with the same scope and label, with the same ordering rules as a first attempt, and discards the old entry when the new one starts. This replaces the snapshot-specific Retry choice.
- **Check is a refresh**, a tracked `router.refresh()`. It does not say what it found. Saying so would need a lookup per operation type. The entry stays so the person decides when it is dealt with.
- **A choice that a newer one has replaced is not repeated**, so Try again never overwrites a later choice; it offers Check instead. Dismissing an unsure entry also lets later work of its kind go.
- **Note look, pin and completion are left out.** Look is last-choice-wins, and pin and completion do not go through the tracked path.
- **Pending stays pending.** An operation that is still running offers neither Try again nor Check, so repeating cannot race it.
- **Recover draft stays** for failed operations that carry a draft. It sits beside the new actions.
- **Look.** Each entry is a small paper note in the save note's colours. The actions are icon buttons (🔄 Try again, 👀 Check, ✕ Dismiss) with accessible names and tooltips, following the app-wide icons-over-text rule. The panel keeps its place above the save note and remains a popover on the left in every language.

## Risks

- A repeatable operation that is not really safe would be repeated by a tap. The list above is kept short and each caller is reviewed.
- Account changes during a repeat follow the existing account-changed rules.
