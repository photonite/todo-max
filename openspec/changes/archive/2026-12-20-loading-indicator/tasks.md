# Tasks

## 1. Signal

- [x] 1.1 Add a fetch-activity context with a counter, the 400ms delayed `loading` flag, and a `useTracked()` hook wrapping `router.push` and `router.refresh`
- [x] 1.2 Move the app's own refresh and navigation calls to the hook; leave `refreshSoon` and live updates untouched; cover link clicks

## 2. Indicators

- [x] 2.1 Chip: loading state on the sticky note (ruled lines, lifting corner), priority attention > saving > loading, reduced-motion fallback
- [x] 2.2 Dim in place with placeholder lines for activity and comments in the note screen, and the board's notes grid
- [x] 2.3 Label in en/ar/es for the loading state

## 3. Verification

- [x] 3.1 Unit tests for the counter, the delay and the priority; e2e with a delayed refresh checking the chip and dimming, and that a live update shows nothing
- [x] 3.2 Probe at phone and desktop widths
