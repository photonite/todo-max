# Design

## Decisions

- **Deferred delete, no schema change.** A client provider (like `CompletionProvider`) keeps a list of pending deletions. Confirming hides the note, adds it to the list and starts a 6 second timer; on expiry it calls the existing `deleteTodo` action through the tracked save path so a failure surfaces in the save note. Undo clears the timer and shows the note again.
- **Leaving.** `pagehide` and `visibilitychange` flush pending deletions with `navigator.sendBeacon` (or a keepalive tracked POST) so a closed tab still deletes. Closing before the request leaves is accepted as a rare miss, since nothing is lost, the note simply stays.
- **Confirm in place.** The tile shows a small popover anchored to its delete button with a tick and a cross (icons with aria-labels and tooltips, no visible text), consistent with the open note's confirm.
- **Hiding.** The tile is hidden with a `data-deleting` attribute that the board list and counts respect, so subtasks and order stay intact if undone.
- **Owner only.** Uses the same deletable ids already passed for the open note; others get Leave.
- **Trash** is deliberately not built; the design leaves room (a `deleted_at` flag could replace the timer later).

## Risks

- Browser tab killed before the beacon sends: the note stays, which is safe.
- A second device sees the note until the delete runs; acceptable for a 6 second window.
