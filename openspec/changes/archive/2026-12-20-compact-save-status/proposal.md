# Proposal

## Why

The save activity panel is a large card at the bottom-right that lists every save and keeps finished ones until dismissed. Most of the time everything worked, so it only adds noise. People need to know that saves are running and when one fails, nothing more.

## What Changes

- Pending saves show as a small chip at the bottom-left: a small sticky note in the app's own style (folded corner that gently lifts while saving) showing the number of pending saves, with no visible text.
- The chip appears only when a save is still pending after 400ms, so quick saves show nothing.
- When every save has succeeded the chip disappears and finished entries are dropped; nothing is left to dismiss.
- A failed or uncertain save turns the chip into a warning with a count and a message naming what failed; it opens the existing list with Retry, Recover and Discard, and stays until each is resolved.
- The chip stays on the physical left in every language, including Arabic.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `form-operations`: how pending, successful and failed saves are surfaced.

## Impact

`src/app/_components/operation-status.tsx`, a little CSS in `src/app/globals.css`, labels in `messages/{en,es,ar}.json`, and the e2e specs that read the old panel. No database, route or owner changes.
