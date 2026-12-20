# Proposal

## Why

Styling an open note is slow. Each color, paper, size or frame click runs a server action that re-renders the whole layout, the note only changes when that returns, and every control on the note is disabled until it does. This is automatic saving, which `form-operations` says must stay responsive.

## What Changes

- A style choice on an open note shows at once, before it is saved.
- Style controls, and the other controls on the note, stay usable while a style save runs; nothing is disabled for it.
- Style saves go through the tracked-save path already used for board settings, ordered per note and setting so an older choice can never overwrite a newer one.
- A save that fails puts the previous look back and says so.
- A small saving mark on the look button shows work in progress.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `todos`: choosing a note's look applies at once and does not lock the note.

## Impact

`src/app/_components/todo-screen.tsx`, a new client for the existing tracked look, size and frame routes, `src/app/_components/look-panel.tsx` (no longer disabled), unit tests for the client and an e2e for rapid choices. No database, API route or message changes except one saving label.
