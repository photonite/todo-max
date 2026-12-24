# Design

## Context

The art is drawn in four different ways today:

- **Glyphs** are 32 React components in `src/app/_components/glyph/`. Each one is inline SVG in fixed colors, exported through `glyphs.tsx`.
- **Inline icons** are about 30 SVGs written directly in components with `stroke="currentColor"`. They are spread across checkbox, sort menu, filters, theme switch, bell, hourglass, sync cue, new-todo, wordmark, back arrows, timeline, todo row and footer. Some are driven by props: sort kind, `slashed`, `active` and the theme mode. Some carry class hooks that CSS animates: `.tick`, `.load-glass`, `.sync-star`, `.mark-smile` and `.mark-bar`.
- **Emoji** are OpenMoji. `src/app/openmoji/[code]/route.ts` serves them from `node_modules/openmoji`. `openMojiUrl()` in `src/lib/openmoji.ts` builds their URLs, and `icon.tsx`, `rich.tsx` and `emoji-picker.tsx` use it. A few frame stickers point at `public/emoji/*.svg`.
- **Stickers, tapes and paper patterns** live in `globals.css`. They are data URIs, plus `url(/emoji/…)` and `public/stickers/vacation.svg`. Frame ids are listed in `src/lib/todos/notes.ts` and in the database check `todo_frames_frame_check`. The newest version of that check is in `20261220110000_status_frames.sql`.

The new art is in `~/Downloads/papelito-art/{paper,line}`, with the same folder layout and file names as the export made from the app. It is outside the repo, so it has to be copied in.

What the redrawn files look like:

- Most new SVGs are outlined: there are no strokes, so a single drawing can't be re-stroked.
- The paper checkbox draws the box and the tick as separate paths, and the paper mark keeps its smile (`M16 35Q28 48 40 35`) as its own path. Those two can still be animated.
- The line mark and the hourglasses are one path each.
- `line/inline-icons` has stray files (`pin 2.svg`, `pin-slashed 2.svg`, `timeline-0 2.svg`, plus `find.svg` and `people.svg`). It is also missing `footer-0` and `footer-1`.

## Goals / Non-Goals

**Goals:**
- The art goes in once, as files under version control. The app takes every drawing from those files.
- Keep the shape of today's code: glyphs stay React components, and frames stay CSS-driven by `data-frame`.
- Keep every state and animation the specs name.

**Non-Goals:**
- A user setting to choose between the styles. Each place has one fixed style.
- Line emoji, the line mark, line paper patterns and line stickers. They are not imported until a chrome place needs them.
- Redrawing the plain borders as new art (they are simplified in CSS, see §Simpler frames).

## Decisions

### 1. Copy the art into `src/art/{paper,line}` and generate components from it
A one-off script, `scripts/import-art.mjs`, copies the folder into the repo:

- SVGs used as components go to `src/art/{paper,line}/{glyphs,inline-icons}`.
- Emoji, stickers and patterns go to `public/emoji` and `public/stickers` under stable names, and patterns go to `public/papers`.

The script then generates `glyph/*.tsx` (paper) and `glyph/line/*.tsx` (line) from the SVGs:

- It renames attributes to JSX, adds `aria-hidden` and the `className` prop, and keeps `currentColor` in the line art.
- It skips `.DS_Store` files and the stray "… 2.svg" files.
- It maps `pin 2` to `pin` when the clean file is missing.

The script is rerun whenever the designer sends new art.

*Alternatives:*
- `<img src>` for every icon. Rejected: the line art could no longer follow `currentColor` and dark mode, and each icon would cost an extra request.
- Hand-pasting the SVGs. Rejected: it would have to be redone on every redraw.

### 2. Line art is chosen by place, not by context
The chrome imports the `Line*` components directly. That covers the header in `board-list.tsx` and `search-view.tsx`, `sort-menu` (its trigger only), the search box, the `filters` trigger, the `notifications-bell` trigger, `account-menu` and `theme-switch`. Everything else imports the paper ones.

A React context such as `<ArtStyle>` was rejected: it would only add indirection for about eight call sites. The brand mark in the header stays paper, because it is a logo and not an icon. That is why the line mark is not imported.

The bar's own controls (pin, the sort clock, search and the bell) use a third, thinner set from `~/Downloads/papelito-header-icons`, generated into `art/header.tsx`. The sort button uses the header clock for "newest" and the line set's drawing for the other sorts. The set's `people.svg` has no place in the header yet, so it is not imported.

### 3. State and motion are tagged onto the paths after import
The script adds class names to known paths:

- Checkbox: its last path gets `tick`. Unchecked, the box is transparent, so the note's color shows through. The existing `.ink-check` CSS already shows and hides `.tick` and draws it with `pathLength="1"`.
- Mark: the smile path gets `mark-smile`. A `mark-bar` path in the new mark's ink color is added, so the existing morph CSS keeps working.

The hourglass, the sync star and the sync cue keep their wrapper classes (`load-glass`, `sync-star`, `sync-cue-glass`). Their animation turns or scales the whole drawing, so the paths don't matter.

Icons driven by props keep their switch, but pick between generated components: `sort-*`, `pin` / `pin-slashed`, `filter-off` / `filter-on` and `theme-*`.

### 4. Emoji: Papelito file first, OpenMoji route as fallback
- The full Papelito emoji set (`~/Downloads/papelito-emoji/paper`, 3,944 emoji) goes to `public/emoji/<CODE>.svg`, replacing the 90 there, with its `CREDITS.txt`.
- The script writes `src/lib/openmoji-fallback.json`: the 551 OpenMoji codes the set does not draw. It lists those rather than the drawn ones, so the browser loads a short list.
- `openMojiUrl(code)` returns `/openmoji/<code>.svg?v=…` for a code in that list, and `/emoji/<code>.svg` otherwise.
- The OpenMoji route, `openmoji-codes.json` and `inkPieces` are unchanged.
- A cache-busting `?v=papelito-1` is added to the `/emoji/` URLs, so browsers drop their cached OpenMoji files.

*Alternative:* serve the Papelito files from the same `/openmoji/[code]` route. Rejected: the route name would lie about what it serves, and static files are cached by the CDN for free.

### 5. Stickers become files the CSS points to
- Every `--top`, `--bottom`, `border-image` and `::after` / `::before` data URI or `/emoji/` reference for a frame becomes `url(/stickers/<frame>[-part].svg)`.
- Tape and washi, which are CSS gradients today, become `background: url(/stickers/tape.svg)` and `url(/stickers/washi.svg)` at their current sizes.
- Photo corners stay a CSS gradient. The note's color drives it, and a fixed-color SVG would break the "Same color as the frame" scenario.
- Paper patterns move the same way, to `url(/papers/<paper>.svg)`.
- `globals.css` gets much smaller as a side effect.

### 6. The 27 new frames
- **Ids** (kebab-case, stored): `home`, `cleaning`, `plant`, `key`, `paw`, `cat`, `piggy`, `health`, `gym`, `coffee`, `pizza`, `calendar`, `call`, `mail`, `place`, `car`, `shopping-cart`, `book`, `movie`, `music`, `camera`, `trophy`, `rocket`, `christmas`, `snow`, `rain`, `rainbow-sticker`.
  - The art file `rainbow-top.svg` is imported as `rainbow-sticker`, because `rainbow` is already a border frame.
  - `coffee` was retired once, in `20261217250000_remove_coffee_frame.sql`. Reusing the id is safe, because no rows still hold it.
- **Code:** the ids are added to `FRAMES` and `STICKER_FRAMES`. Four new picker groups go in `frame.tsx`: `groupEveryday`, `groupOutAndAbout`, `groupFun` and `groupSeasons`.
- **Database:** a migration redefines `todo_frames_frame_check` with the full list. Check whether other tables (shared board styling, new-card drafts) have their own frame check, and widen those as well.
- **Borders:** see §Simpler frames.

## Stickers only

- A sticker frame draws no line around the card: just its sticker on the top right corner (stars, flowers and glitter too). Shaped card edges and color highlights were tried and dropped.
- Some frames bring a second sticker through `--extra` on `::after` (any sticker frame but stars, flowers and glitter, which keep their own): two vacation palms, flight stamps, butterfly rose, Christmas holly, school diploma, a party balloon, birthday hat, cat yarn, paw bone, rain boot, rocket planet, music record, moon stars and coffee medialuna. It sits mostly outside the bottom left corner (48px, `bottom: -20px; left: -22px`) so it never covers the checkbox or title; `--extra-w/-h/-x/-y/-turn` adjust one frame. A second sticker never repeats its top one. The drawn ones, and the retouched flight plane (outlined so its body stands off its white border), the school cap without its diploma and the gulls that replace the vacation island, live in `public/frames`, because the import script clears `public/stickers` (and skips the imported ones they replace). Paperclip, push pin and binder clip are bigger, at the top right corner, mostly above the edge. On the phone open todo the second sticker sits next to the first; samples, compact results and the style-button preview leave it out.
- The style panel shows every frame in one compact grid of eight columns, in group order with no dividers, and the papers in rows of eight. On a phone they wrap instead of scrolling sideways (they were sideways strips before).
- Plain borders are one clean line just inside the card: marker 2px, double 4px, stamp a 3px dotted line, rainbow a 2px gradient line, polaroid a 5px white mat with a deeper bottom.

## Risks / Trade-offs

- **A few typed emoji still look like OpenMoji.** These are the 551 codes the set lacks, mostly lone modifiers and symbols. → This is accepted. The fallback keeps every emoji drawn.
- **Attribution.** Most of the set is adapted from OpenMoji under CC BY-SA 4.0. → The privacy page credits it, and `public/emoji/CREDITS.txt` ships with the files.
- **Outlined art can't be recolored or re-stroked.** The line art follows `currentColor` as a whole, which is enough for dark mode. → For paper art, check contrast on dark notes with the existing frame-visibility e2e checks.
- **The redraws change sizes and offsets.** The `viewBox` is 72 for emoji and stickers, 48 for glyphs, and 24 for the old inline icons. Stickers positioned by `--top` could look shifted. → Use `background-size: contain` on the existing boxes, then review the frame sample page and each frame on a note at every note size.
- **Stray or missing line files.** → The import script fails loudly when a file the app needs is missing, such as `line/inline-icons/footer-*`. The footer icons stay paper until line versions arrive. They sit outside the chrome anyway.
- **Bundle size.** 32 line glyph components are added, at about 1 to 3 KB each. → They are tree-shaken, and only the about 10 used in the chrome ship.

## Migration Plan

1. Land the art, components and CSS. The migration only widens the frame check: it is additive, and existing rows stay valid.
2. Rollback: revert the commit. If no new frames were saved, also restore the previous frame check. If rows hold new ids, map them to `null` first. A down-migration that sets new frame ids to `null` is written but not run.

## Open Questions

- **Line versions of the footer icons.** They are not in the line set. They are not needed, because the footer is not chrome.
- **Line emoji.** No chrome place shows an emoji today. Import them when one does.

## Inline icons in outline

A later delivery (`papelito-art 2/paper/inline-icons`) redraws the paper inline icons in the header's thin outline, in `currentColor`. `scripts/import-art.mjs` takes that folder as an optional fourth argument and builds `art/paper.tsx` from it. The todo checkbox stays the paper one, because it needs an empty state and the outline one is always ticked. The outline hourglass has no sand of its own, so the whole glass pulses while a save is pending. The header's menus take their inline icons (sort, themes, filters) from the same folder, and the header's sort button shows the same outline as the sort menu for every sort. An icon chosen in the app itself sits in `scripts/art-inline` and wins over the delivered one (the "My order" sort, four squares with one lifted and a heart; the status filter, a tick and lines over a circle; the assignee filter, a target with an arrow). The search panel's status tab shows that status icon too, in place of the 🗒️ emoji, and the status choices are outline drawings chosen the same way (an empty circle for to do, a half-filled one for doing, a ticked one for done, a folded sheet for a note) in place of their emoji. The script's SVG-to-JSX step keeps a `<rect>`'s own width and height; it used to strip them, which had not mattered before the outline set. The rest of that delivery (stickers, line glyphs) is not imported.
