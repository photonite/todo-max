# Design

## Context

Note colors are plain values in `globals.css`: six light tokens, and six dark ones that are the light ones with saturation cut roughly in half (26–50%) and lightness 67–78%. Dark ink on every one of them is already at least 5.9:1, so contrast is not the problem; the muddy look is.

Frames are drawn by one element per note. Their borders use fixed hex colors per kind (orange for stars, pink for flowers, red for marker, and so on), and the stickers (star, flower, heart, flame, seal) carry their own white halo. Coffee stain is a faint brown ring at about 0.3 opacity. Photo corners are solid `#3b362e`. Washi tape is fixed to the top center. The picker draws each frame as a 22 pixel sample.

## Goals / Non-Goals

**Goals:**
- Dark notes that look like their light colors at night, with the same hues.
- Every frame visible on every note color, in both modes, without a per-color table.
- A picker where the frames can be told apart.

**Non-Goals:**
- New note colors (coral, teal) and any change to the set of colors, papers or frames. This avoids touching the database checks, the emails and the color picker.
- Changing the sticker artwork or the placement rules already agreed on phone.

## Decisions

**Dark palette by hue-preserving values, chosen by eye and checked by number.** Keep each light color's hue, raise dark saturation to roughly 55–70%, lower lightness to about 60–66%, then check dark ink on each stays at 4.5:1 or better and that the six remain distinct from one another in a screenshot. Alternative: compute dark colors with a formula from the light ones. Rejected: six hand-tuned values are easy to read and tune, and a formula would hide the one value that looks wrong.

**Border colors derived from the note, stickers left alone.** Where a frame draws a border or line (marker, dashed, double, stars, flowers, glitter, fire, heart, corners), its color is mixed from the note's own color and the ink, so it is always a deeper shade of the note and always shows against it. The stickers keep their art, because their white halo already makes them visible on any color. Alternative: a table of frame colors per note color (14 by 6 by 2 modes). Rejected: too many values to keep right.

**Marker stays distinctly marker.** A marker frame keeps a hand-drawn red-ish stroke, but mixed toward the note so it is visible without being the same red on every note. Decision to confirm by screenshot on the pink note, where red and pink are closest.

**Coffee stain gets a real stain.** Raise the ring's opacity and add a second, darker partial ring plus the drop, using the ink color so it reads on light and dark notes.

**Photo corners use the note's ink.** The corners take the ink color at high opacity instead of solid black, so they are not harsher than the text in dark mode.

**Washi tape moves to the top-left corner on small notes.** On a small note the centered tape covers the title; at the corner it overlaps only the empty margin. Full-size notes keep it where it is.

**Picker grouped, with larger samples.** Three labelled groups (borders, stickers, tapes), samples about 30 pixels, with no frame first. Group labels are for sighted scanning; each sample keeps its accessible name.

## Risks / Trade-offs

- Deeper dark notes get closer to the dark page; each color needs a screenshot check next to the page color so they still stand out. Fallback is raising lightness a little for that color only.
- `color-mix` is supported by every current browser; older browsers fall back to the fixed colors, which is the current look. No functional loss.
- Browser tests that select frame samples by position may need adjusting for the groups; selectors by accessible name keep working.
