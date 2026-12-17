# Proposal

## Why

Reviewing the board in light and dark showed three problems. In dark mode the note colors lose about half their saturation and turn muddy (yellow looks mustard, orange looks khaki, green looks grey), and they stay fairly light, so they glare against the dark page. Several frames are weak: the photo corners are harsh black on dark notes, the washi tape sits on top of the title of small notes, and frames with a fixed color disappear on a note of the same color (an orange border on an orange note). And the frame picker shows 14 samples at 22 pixels that are hard to tell apart.

## What Changes

- More frames to choose from: push pin and binder clip (stuck on), ribbon, moon, sun, butterfly, sunflower and, for the todos plans, vacation, flight, trip, wedding, sport, shopping, gift, birthday, party, school and work (stickers), and stitched, postage stamp, rainbow and polaroid (borders).
- Dark mode note colors are redone: each keeps its hue and keeps more of its saturation, with a lower lightness, so notes look like the same colors in the dark rather than dusty versions of them. Dark text on them stays at least 4.5:1.
- Frames take their colors from the note they are on (a deeper shade of the note's color) instead of fixed colors, so a frame is always visible against its note, in light and in dark.
- Coffee stain is made clearly visible in both modes. Photo corners use the note's ink color, not solid black. Washi tape moves off the title on small notes.
- The frame picker shows larger samples, grouped as borders, stickers and tapes.
- No new note colors are added. Coral and teal were considered and left out for now.

## Capabilities

### New Capabilities

### Modified Capabilities
- `appearance`: the requirement for notes in dark mode asks for hue and saturation to be kept, not only a dimmed pastel.
- `todo-frames`: frames must stay visible against any note color in both modes, and the picker groups the frames and shows them large enough to tell apart.

## Impact

- `src/app/globals.css`: dark note color tokens, frame colors and the corners and washi rules.
- `src/app/_components/frame.tsx`: the picker's grouping and sample size.
- No database, action or email changes. Emails keep their own colors.
- Browser tests that look at frame samples may need their selectors adjusted for the groups.
