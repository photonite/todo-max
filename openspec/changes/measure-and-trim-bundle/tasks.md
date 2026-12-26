# Tasks

## 1. Measure

- [ ] 1.1 Rebase onto main after `split-big-components` is merged. Run `npx next build` and `npx next analyze`, and record first-load JS and CSS for the board, the open card, search and login in a table in `docs/development.md` under "Bundle size". Verify: the table is filled in, and the doc names the commands used.
- [ ] 1.2 List the ten largest modules in the board page's client graph, with their sizes and which import pulls each in. Verify: the list is in the PR description and names each module's importer.
- [ ] 1.3 Take screenshots of the board, the open card, search and login in light and dark themes as the visual baseline. Verify: eight images saved with the PR.

## 2. Cut JavaScript in order of measured size

- [ ] 2.1 For the largest proven cost: if it's the Supabase client, load it in each of its five client components only when it's needed (on idle for live refresh and notifications, on click for Google sign-in). Verify: the board page's first-load JS drops by the amount recorded, and the browser suites covering live refresh, notifications and login pass.
- [ ] 2.2 For the art and glyphs: change `scripts/import-art.mjs` so drawings can be imported one at a time, rerun it, and update the 18 importers. Verify: the art output diff changes only how drawings are exported, the board page's JS drops, and the screenshots match the baseline.
- [ ] 2.3 Repeat for any other module in the top ten that's over about 5K and not needed at first paint. Verify: each cut's before and after numbers are in its commit message, and the covering suites pass.

## 3. Trim CSS

- [ ] 3.1 Find unused rules in `globals.css` with the browser's coverage tool on the main screens, plus a code search for each selector (including dynamic prefixes such as `note-`, `surface-` and `data-color`). Delete the rules confirmed unused. Verify: the screenshots match the baseline across note colours, papers and frames, and `npm run test:e2e:full` is green.
- [ ] 3.2 Move rules used by only one route into a CSS file imported by that route's layout. Verify: the global CSS size drops, the screenshots match, and the e2e suites are green.

## 4. Record the result

- [ ] 4.1 Update the "Bundle size" table with the after numbers next to the before ones, and add the command for measuring again. Verify: the doc shows both columns, and the full test run (quick checks, `test:db`, `test:e2e:full`) is green.
