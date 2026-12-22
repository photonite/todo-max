# Proposal

## Why

When a save gets no answer, the Save activity panel says "Outcome unknown. Check before trying again." and offers nothing to do about it. Retry exists only for two kinds of operation, and the panel is a plain bordered popover with underlined links that does not look like the rest of the app.

## What Changes

- Every entry in the Save activity panel that needs attention always offers an action: Try again where repeating is safe, Check where it is not, and Dismiss on every entry.
- Operations declare whether repeating them is safe. Those that end in the same state however often they run (delete, leave, board settings and sharing choices, sort and pin choices, deleting a subtask, attachment or comment, withdrawing an invitation, disabling a link) offer Try again. The rest (creating a note, comment, invitation or attachment) offer Check, which refreshes the data so the person can see whether it landed.
- The actions are icons with labels and tooltips, not underlined words.
- The panel is drawn as small paper notes in the app's own style, with one plain sentence for each state.

## Capabilities

### New Capabilities

### Modified Capabilities
- `form-operations`: pending and unsure work gets clear actions, and the panel matches the app.

## Impact

- `src/lib/form-operations/operation-owner.ts`: a `repeatable` option and a way to run an operation again.
- `src/app/_components/operation-status.tsx` and `globals.css`: the panel, its actions and its look.
- Callers that start safe-to-repeat operations: board deletion, board settings and sharing, sort, and the deletes and withdrawals in the note.
- Messages in en/es/ar.
