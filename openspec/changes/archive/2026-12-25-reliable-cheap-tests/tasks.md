# Tasks

## 1. Noise data that exposes the problem

- [x] 1.1 Write `supabase/noise.sql`: two other users, plus todos titled like the fixtures (`trip`, `A todo`) with boards, comments, frames, sizes and notifications. Use fixed ids and `on conflict do nothing`, and put a header note asking new RLS tests to add their table here. Verify: running it twice on the local database succeeds both times.
- [x] 1.2 Run `npm run test:db` after the noise script on the local database and record which files fail. Verify: the list includes the eight known files (comments, notes, notifications, shared_board_presentation, subtasks, todo_frames_rls, todo_sizes_rls, todos_rls).

## 2. Scope the database tests to their own rows

- [x] 2.1 Fix the whole-table counts in `todo_frames_rls`, `todo_sizes_rls`, `comments` and `subtasks` by filtering on the test's own fixture todos or users. Verify: these four files pass with the noise data present.
- [x] 2.2 Fix the title lookups (`pg_temp.id(title)`) in `notes`, `shared_board_presentation` and `todos_rls` to look up by owner and title. Verify: these three pass with the noise data present.
- [x] 2.3 Fix `notifications` to list only fixture recipients instead of labelling every other recipient `mia`. Verify: it passes with the noise data present.
- [x] 2.4 Grep every other test file for unscoped `count(*)` and title-only lookups run as an admin role, and fix any found. Verify: `npm run test:db` passes in full, both with the noise data and on a database without it (CI's fresh start covers the second case).

## 3. CI runs the tests beside unrelated data

- [x] 3.1 Add a step to `.github/workflows/release.yml` between "Start local Supabase" and `npm run test:db` that loads `supabase/noise.sql` with `psql`. Verify: the workflow file still parses (`npx yaml-lint` or a dry read), and the step order is start, noise, tests.
- [x] 3.2 Check the guard works: temporarily put a whole-table count back in one test locally and confirm it fails with the noise data loaded, then revert it.

## 4. Parallel browser suites from the repo

- [x] 4.1 Make `playwright.config.ts` read `E2E_PROD=1`. When it's set, use `next start` on its own port with `workers: 4`, keeping `fullyParallel: false`. Otherwise keep today's dev setup. Add a `test:e2e:full` script that builds, then runs with `E2E_PROD=1`. Verify: `npm run test:e2e:full` runs every suite and reports the total time.
- [x] 4.2 Move the single-header wait into `e2e/local-session.ts` as `waitForSingleHeader`, and use it in `board-style-popover.spec.ts` after each reload. Verify: that suite passes 3 runs in a row.
- [x] 4.3 Replace the fixed `waitForTimeout` pauses that only wait for the page to settle with waits on the actual condition. Leave the ones that cover real app timers, each with a one-line reason. Verify: the touched suites pass.
- [x] 4.4 Run `npm run test:e2e:full` 3 times. Any spec that fails only in parallel gets its shared data made unique. Verify: 3 green runs, each well under today's 5.2 minutes, with the times recorded in the PR.

## 5. Document the way to run tests

- [x] 5.1 Note in `docs/development.md` which command to use for what: one suite while working, `test:e2e:full` before a commit, and `test:db`, which is now safe on a local database (replacing the line saying it "expect[s] a database with no todos in it"). Verify: the commands listed match `package.json`.

## Workflow follow-up

- Harden the timing-sensitive tests that show as "flaky" in `test:e2e:full`, then drop `retries: 1`. Seen so far: notes (create and change; drop among pinned), inline-edit (caret), loading-indicator (slow-load chip), board-search (live refresh), board-style-popover (no navigation after a late board save).
