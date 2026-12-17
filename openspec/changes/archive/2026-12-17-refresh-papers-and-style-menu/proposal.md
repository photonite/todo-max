# Proposal

## Why

Reviewing the notes showed that the existing papers are weak: on tilted notes the one-pixel lines of lined and grid paper break up, lined paper cuts through the text, dotted paper is almost invisible (and gone in dark mode), and the four papers differ in weight without a pattern. The style popover has three unlabeled rows of swatches, three different ways of showing the selection, an unclear size row and a bright cream slip in dark mode. There is also room for papers that feel more like real paper.

## What Changes

- Patterned papers carry color, not just a shade: stripes, checks, polka dots, waves, confetti, starry, hearts, linen, leaves and clouds each have their own hue.
- New papers: kraft (warm cardboard tone with a faint fiber texture), crumpled (soft folds), vertical, horizontal and diagonal stripes, checks (gingham-style squares), polka dots, waves, confetti, grain, starry, hearts, linen, leaves and clouds.
- Lined and grid paper are retired (lined becomes horizontal stripes, grid becomes checks), and dotted paper is replaced by polka dots, large enough to see in both modes.
- Comment slips follow the new papers the way they follow the existing ones.
- The style popover gets a label for each group (Color, Paper, Size, Frame), one selection style for every group, size choices that show the note growing, and a dark surface in dark mode.
- Frames, the frame picker and dark note colors are handled by the change `refresh-colors-and-frames`; this change does not touch them, except that the popover's frame group keeps the grouping made there.

## Capabilities

### New Capabilities

### Modified Capabilities
- `todos`: the paper choices grow from four to seven, and the style popover is described.
- `appearance`: every paper must keep text legible and its pattern visible in both modes.

## Impact

- Database: one migration widening the allowed paper values on `todos` (two migrations, one per round of papers), and a pgTAP test for the new values. It is applied to the local database after a backup, because that database holds real data.
- `src/lib/todos/notes.ts`: the list of papers and their small marks.
- `src/app/globals.css`: the paper patterns, the comment slips on each paper, and the popover.
- `src/app/_components/todo-form.tsx`, `todo-screen.tsx`: the popover groups and selection style.
- Emails do not draw papers, so they are unchanged.
