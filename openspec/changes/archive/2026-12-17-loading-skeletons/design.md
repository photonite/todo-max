# Design

## Context

The board's `TodoList` is an async component that renders the header itself, and the layout wraps it in a `Suspense` whose fallback is a paragraph. The todo screen and the invitation page do the same with their own fallbacks. Notes are styled by `data-color`, `data-paper` and a tilt from `tilt(id)`, and every one of those already works without data.

## Goals / Non-Goals

**Goals:** the page has its shape before its data; no layout shift when data arrives; looks like the app in both modes.

**Non-Goals:** predicting what the board will contain, remembering the last board, skeletons for menus or popovers, and loading states for actions that already show a pending state.

## Decisions

### A fixed set of notes
Six placeholders with fixed colors, papers and heights (a few lines each), so server and client markup are identical and nothing is random. Alternative: render as many as the user had last time, rejected as machinery for a state that lasts a few hundred milliseconds.

### The header is in the fallback, not behind the data
The fallback renders the same header markup as the loaded page, with the title and the pad's size reserved, and grey circles where the filters, bell and account will be. To keep both in step, the header's frame (sticky bar, spacing, title) is one shared component and the loaded header fills it. Alternative: a copy in the fallback, rejected because they would drift apart.

### Paper placeholders, not grey boxes
Placeholders reuse the `note` class with `data-color`, so they pick up the dark-mode paper colors for free. Lines are rounded bars in the note's own ink at low opacity. They are `aria-hidden` and the region says it is busy.

### Soft pulse
Opacity between 0.55 and 1 over 1.6 seconds on the bars only, not the notes. Disabled under `prefers-reduced-motion`. Alternative: a moving shimmer, rejected as tiring to watch.

### Same grid as the real board
The placeholder grid uses the same column and gap classes as the board and does not use the masonry script, which would need measurements before there is any content.

## Risks / Trade-offs

- A placeholder that is taller or shorter than the real notes makes the page shift anyway → heights vary, and a small shift is acceptable. A large one would defeat the purpose, so it is checked in the browser at both sizes.
- The shared header component couples the loading and loaded states → that is the intent.
