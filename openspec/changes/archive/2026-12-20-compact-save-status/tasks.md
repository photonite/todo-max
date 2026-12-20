# Tasks

## 1. Chip

- [x] 1.1 Derive pending/attention/succeeded counts in `operation-status.tsx` and render a bottom-left chip (sticky-note loader with folded-corner animation + count, aria-label/tooltip) shown only after 400ms of pending work
- [x] 1.2 Discard succeeded operations once nothing is pending or needs attention, then hide the chip
- [x] 1.3 Warning state with count for failed/unknown/notice; opens the existing list with Retry, Recover, Discard and the failure message; opens on first failure
- [x] 1.4 Phone offset above the footer, reduced-motion fallback (static note, pulsing dot), live-region announcements

## 2. Text and tests

- [x] 2.1 Messages in en/es/ar (saving count, saved, failed label); the chip stays on the left in Arabic
- [x] 2.2 Update specs and e2e that read the old panel; add a unit/e2e check for the 400ms delay, auto-disappear and failure state
- [x] 2.3 Probe at phone and desktop widths (en; Arabic position covered by a unit test)
