# Design

- Remove pending-operation checks from `requestClose`/`cancel`/`requestLeave` handlers so closing detaches `active.current = false` and closes immediately.
- Retain `hasUnsaved()` / `sharingDirty.current` checks using the pink `ConfirmNote` dialog (`leave.*` messages).
- Drop the now-unused `formOperations.leave*` and `formOperations.stay` keys in all three locales.
