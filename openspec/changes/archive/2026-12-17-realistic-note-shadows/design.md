# Design

## Context

Notes share one `.note` rule with a single two-part box shadow (see `src/app/globals.css`). Papers and frames are drawn over it, and notes can be tilted and dragged with a live reorder, which shows a carried copy of the note. Layered resting shadows, paper shading and a curled corner were built and compared on the real board; the owner kept the resting look and asked for a shadow only on hover.

## Goals / Non-Goals

**Goals:**
- A realistic drop shadow when a note is touched, in both color modes.
- No change to a note at rest, to colors, contrast, layout, data or behavior.

**Non-Goals:**
- Any change to the resting shadow, paper shading, a curled corner, per-note variation or a look switch: tried and left out.
- Animating anything beyond the shadow change.

## Decisions

- **The resting shadow moves into a variable, unchanged**, and the lifted shadow is a second variable, so a note's look is its two values.
- **One light from straight above**, so the lifted shadow falls straight down, centered under the note, in four layers (tight, mid, wide and long) that span the note and a little beyond, deep as if it is raised, with negative spreads that keep it off the top.
- **The lift is a class on the board note** that applies on hover, focus-within and inside the carried copy used while dragging. The class is not on menus or popovers, which keep their shadow.
- **Dark mode scales the lifted shadow with a `--shade` variable**, because soft shadows barely show on a dark board.
- **The transition is inside the reduced-motion guard.** Outside it the shadow still changes, without transition.

## Risks / Trade-offs

- A large blurred shadow on a hovered note repaints a wide area. Only one note is hovered at a time and the blur is not animated.
- A shadow under the bottom row of notes can reach the page edge or the footer. Checked by eye.
