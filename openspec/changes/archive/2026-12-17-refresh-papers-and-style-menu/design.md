# Design

## Context

A paper is a value stored on each todo (`plain`, `lined`, `grid`, `dotted`), limited by a check constraint, listed in `PAPERS` in `notes.ts` with a small mark for its button, and drawn by `[data-paper]` rules in `globals.css`. Comment slips repeat the same rules under `.slip`. The style menu is in `todo-screen.tsx` (color, paper, size and frame rows) and the new-todo form (`todo-form.tsx`) has its own color and paper rows.

Lines are drawn as one-pixel gradients at a fixed 28px (21px on slips, 22px for grid), with an alpha of about 0.07. They are independent of the text's line height, and on tilted notes the browser antialiases them unevenly.

## Goals / Non-Goals

**Goals:**
- Three new papers that look like real paper.
- Existing papers that stay crisp and visible, in both modes, with a consistent weight.
- A style menu that explains itself.

**Non-Goals:**
- Fonts, ink colors and note shapes (torn or curled edges). Considered and left out.
- Any change to frames, the frame picker or dark note colors, which belong to `refresh-colors-and-frames`.
- Per-user papers. Papers stay the todo's, shown to everyone like today.

## Decisions

**Widen the check constraint in one migration.** Drop and re-add the check with seven values (`legal`, `kraft`, `crumpled` added), keeping the existing default. No data is rewritten, so existing todos are untouched. The local database holds real data: back it up first and compare a snapshot before and after, as for earlier migrations. A pgTAP test covers the new values and a rejected one.

**Line weight by a shared variable.** Papers use a common `--paper-line` and a width token, set per paper from a single scale (dotted lightest, lined, grid), so the step in weight is deliberate instead of accidental. Lines are drawn two device pixels thick at lower alpha where a one-pixel line shimmers on a tilted note, which keeps them crisp without getting heavier. Alternative: SVG patterns. Rejected: data-URI SVG backgrounds blur on rotation too, and gradients are already what the code uses.

**Rules kept light, not aligned to the text.** Text on a note has different sizes in different places (the board's small description, the open todo's large one), so no single line spacing can run under all of it. Lined and legal pad rules therefore stay at a fixed spacing and are kept light enough, two pixels at low alpha, that text over them stays easy to read. This is a change from the first plan, which tried to align the lines to the text.

**Dotted: bigger and stronger.** Dots grow slightly and use the same line token at a higher alpha, with a dark-mode value that actually shows.

**Legal pad.** Lined paper with a vertical red margin line about 2.5rem from the left; the title and text keep their position and start to the right of the line only where space allows, so nothing is covered. A thin top bar in a darker shade of the note gives the pad look.

**Kraft and crumpled as layered backgrounds.** Both are CSS-only: kraft is a warm tint mixed into the note color plus a faint fiber texture from stacked gradients; crumpled is a few very soft diagonal shading bands and a light noise layer. Both stay within the contrast requirement because the texture is capped at a few percent of lightness. Alternative: image textures. Rejected: extra files to load, and they would not follow the note color or dark mode.

**Style menu.** Four labeled groups, one selection mark (a ring around the current choice) for all of them, size choices drawn as three notes of growing size, and the popover surface taking a dark paper tone in dark mode. The frame group keeps the grouping from `refresh-colors-and-frames`, so the two changes should be applied in that order, or the frame group rebased if this one goes first.

## Risks / Trade-offs

- Text over textured paper is the main legibility risk. Every new paper is checked for contrast against the ink in both modes and every note color, and the texture is reduced for any combination that fails.
- Rules can still pass behind a line of text, since they are not aligned to it. They are kept faint for that reason.
- This change and `refresh-colors-and-frames` both edit `globals.css` and the popover. They are independent in behavior but may conflict in the file; apply one, then the other.
