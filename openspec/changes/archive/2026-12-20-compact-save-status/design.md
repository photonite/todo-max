# Design

## Context

`OperationStatus` renders a fixed `<aside>` with `<details open>` listing all operations from `useOperations()`. Succeeded entries persist until dismissed. Recovery dialogs and `retry()` live in the same component and stay as they are.

## Decisions

- **Chip over panel.** Derive `pending`, `attention` (failed, unknown or notice) and `succeeded` counts. The chip is a button (`fixed left-4 bottom-5 z-40`, physical `left`, so Arabic is unchanged) as a small sticky note in the app's own style (yellow paper, folded corner, slight tilt, soft shadow, like the notes and the logo) with the count written on it; aria-label and tooltip carry the text ("Saving 2 changes"); no visible words.
- **400ms delay.** A `shown` flag turns on via a timer started when `pending > 0` and cleared when it reaches 0, so quick saves never render. Once shown, it stays until nothing is pending to avoid flicker.
- **Auto-clean.** When `pending === 0` and `attention === 0`, discard every succeeded operation with `owner.discard(id)` and hide the chip.
- **Failures.** When `attention > 0` the chip is a warning with the count and opens the existing list (Retry, Recover, Discard, error text). It opens by default on the first failure so the message is seen. A polite live region announces "Saving 2", "Saved" and failure messages.
- **Phone.** Sit above the footer (`bottom-12`) so "Papelito · Privacy" stays uncovered.
- **Loader.** No generic spinner: the note's folded corner lifts and settles in a slow loop, and the note sways a few degrees. Under reduced motion it is static with a pulsing dot. A failure turns the note red-tinted with a `!` and the count, a success briefly shows a tick before it fades.

## Risks

- A save that fails within the first 400ms: the chip must show for failures regardless of the delay, since `attention` bypasses it.
- The dev badge at the bottom-left may overlap the chip in development only.
