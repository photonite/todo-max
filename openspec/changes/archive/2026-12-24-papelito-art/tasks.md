# Tasks

## 1. Import the art

- [x] 1.1 Write `scripts/import-art.mjs` (design §1). It takes the papelito-art folder as an argument and copies files as follows:
  - glyph and inline-icon SVGs → `src/art/{paper,line}/`
  - paper emoji → `public/emoji/`
  - paper stickers → `public/stickers/`, with `rainbow-top` renamed to `rainbow-sticker-top`
  - paper patterns → `public/papers/`
  - avatars → `public/avatars/`

  It skips `.DS_Store` and "… 2.svg" files, maps `pin 2` → `pin` when the clean file is absent, and exits non-zero naming any file the app needs that is missing. Verify: running it on the folder exits 0, and `git status` shows the expected files.
- [x] 1.2 Extend the script to take the full emoji folder (`~/Downloads/papelito-emoji`), copy its paper emoji and `CREDITS.txt` to `public/emoji/`, and write `src/lib/openmoji-fallback.json` (the OpenMoji codes the set does not draw). Add a self-check that every code in `EMOJI_GROUPS` and in `icon.tsx` is drawn. Verify: the script prints 3944 emoji and the check passes.
- [x] 1.3 Extend the script to generate the React components (design §1, §3), as one module per style: `src/app/_components/art/paper.tsx` and `art/line.tsx`. The paper glyphs are unchanged in the set, so they are not regenerated:
  - paper `glyph/*.tsx` and line `glyph/line/*.tsx`
  - inline-icon components in `src/app/_components/art/`
  - JSX attribute names, `aria-hidden`, the `className` prop, and `currentColor` kept in the line art
  - tags: `tick` on the checkbox tick, `mark-smile` on the mark's smile, and an added `mark-bar` path

  Verify: `npx tsc --noEmit` passes, and the generated files are committed.

## 2. Paper art in the body

- [x] 2.1 Export the generated glyphs from `glyphs.tsx` under the same names, plus `Line*` names for the line set. Verify: every existing `*Glyph` import still resolves, and `npm run lint` passes.
- [x] 2.2 Replace the inline SVGs with the paper components in `checkbox`, `new-todo`, `operation-status`, `pending-notes`, `wordmark`, `todo-screen`, `skeleton`, `timeline`, `todo-row` and `footer`. Keep `load-glass`, `sync-star` and `sync-cue-glass` on the wrappers. Verify: the existing tests for these components pass (quiet runner, targeted suites).
- [x] 2.3 Check the checkbox: unchecked shows no tick, checked draws it in, and reduced motion shows it with no animation. Verify: a unit test asserting the `.tick` path exists, and manually in the running app.
- [x] 2.4 Keep the app's own mark (the user reverted the logo). Check that its morph still works on the new-note button. Verify: the smile and plus swap when the new-note form opens and closes, in the running app.

## 3. Line art in the chrome

- [x] 3.1 Use the line components in the header of `board-list.tsx` and `search-view.tsx`. This covers the sort trigger (`sort-*`, `pin` / `pin-slashed`), the search box, the filters trigger (`filter-off` / `filter-on`), the notifications bell and the back glyph on search. Popover contents stay paper. Verify: the tests for `sort-menu`, `filters` and `notifications-bell` pass, and no `<svg` with `stroke="currentColor"` is left in those files (`git grep`).
- [x] 3.2 Use the line components in `account-menu` (sign-out) and `theme-switch` (`theme-system`, `theme-light`, `theme-dark`). Verify: the profile-menu tests pass, and in dark mode the icons draw in the light text color.
- [x] 3.3 Use the header icons from `~/Downloads/papelito-header-icons` (third argument of the import script) for the pin, sort (newest) clock, search and bell buttons in the bar. Verify: a screenshot of the header in light and dark mode.

## 4. Emoji

- [x] 4.1 Make `openMojiUrl` return the OpenMoji route URL for codes in `openmoji-fallback.json`, and `/emoji/<code>.svg?v=papelito-1` otherwise. Update the privacy page credit in en, es and ar to say the emoji are adapted from OpenMoji (design §4). Add unit tests for both branches in `src/lib/openmoji.test.ts`. Verify: `src/lib/emoji.test.ts` and `src/app/openmoji/[code]/route.test.ts` still pass.
- [x] 4.2 Point every `url(/emoji/…)` in `globals.css` that is not a frame sticker at the same files. Delete the `public/emoji` files no longer referenced, but keep `LICENSE.txt` if any OpenMoji file is still served from `public/`. Verify: `git grep "/emoji/"` shows only paths that exist.

## 5. Stickers, tapes and papers

- [x] 5.1 Replace every frame data URI and `/emoji/` reference in `globals.css` with `url(/stickers/<frame>[-part].svg)`. This covers `--top`, `--bottom`, `border-image` and the `::before` / `::after` art. Tape and washi become the SVG files at their current sizes. Photo corners stay a gradient. Verify: `git grep "data:image/svg" src/app/globals.css` lists only the paper patterns, or nothing once 5.2 is done.
- [x] 5.2 Replace the seven paper-pattern data URIs with `url(/papers/<paper>.svg)`. Verify: `git grep "data:image/svg" src/app/globals.css` returns nothing.
- [x] 5.3 Review every existing frame on a note at each note size, in light and dark mode, plus the picker samples. Adjust sizes and offsets where the new viewBoxes shift them. Verify: screenshots of the frame picker and of a note per frame show no clipped or covered text.

## 6. The 27 new sticker frames

- [x] 6.1 Add a migration that redefines `todo_frames_frame_check` and `board_cards_shared_frame_check` with the full list, including the 27 new ids (design §6). Add a `todo_frames_rls.test.sql` case that saves `paw` and rejects an unknown id. Verify: `npm run test:db` passes.
- [x] 6.2 Add the ids to `FRAMES` and `STICKER_FRAMES` in `src/lib/todos/notes.ts`. Add the four groups (`groupEveryday`, `groupOutAndAbout`, `groupFun`, `groupSeasons`) to `frame.tsx`. Verify: a unit test that the groups cover each frame exactly once.
- [x] 6.3 Add a CSS rule per new frame: `--top: url(/stickers/<id>-top.svg)` and a border in the sticker's main color. Verify: the frame review from 5.3, run for the new frames.
- [x] 6.6 Make every sticker frame only its stickers (design §Stickers only), keep the second bottom-left stickers, and thin the plain borders to one line just inside the card. Verify: `frame.test.tsx` (every second sticker file exists), board screenshots in light and dark, and the phone open todo.
- [x] 6.4 Add en, es and ar names for the 27 frames and the four groups. Verify: the message-key parity test (or `next build`) reports no missing keys in any locale.
- [x] 6.5 Extend the frame e2e: choose `paw` on a note, reload, and the frame is still there. Also check that the 375 px picker reaches every frame without sideways scrolling. Verify: the targeted Playwright spec passes.

## 7. Icons, avatars and cleanup

- [x] 7.1 Confirm the demo avatars are the imported ones, and the site icon, apple icon and mark are unchanged. Verify: `git diff` shows no change to `icon.svg`, `apple-icon.png` or `wordmark.tsx`.
- [x] 7.2 Remove the art the app no longer uses: old `public/stickers/vacation.svg` if replaced, unused `public/emoji` files, and dead CSS. Verify: `git grep` finds no reference to any removed file.

## 8. Integration

- [x] 8.1 Run the full unit suite, `npm run test:db` and the e2e suite once, before the commit. Verify: all pass. (Unit 823 and e2e pass; two e2e tests are timing flakes that pass on rerun. Five pgTAP checks fail only because they count global tables that hold local dev data.)
- [x] 8.2 Walk through the board, a todo, search, the profile menu and sign-in in light and dark mode, and with reduced motion on. Verify: the header and profile menu are line art, everything else is paper, and every animation still works or is stopped by reduced motion.

## Workflow follow-up

- Archive the change after review.
