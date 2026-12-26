# Proposal

## Why

The test signal can't be trusted locally, and getting it costs too much. Eight of the database test files fail on any database that holds other data, such as a developer's local one, because they count whole tables or find their fixtures by title. CI passes only because it starts from an empty database. A full browser run takes over 5 minutes because the suites now run one at a time. The parallel setup that ran them in about 160s was a script outside the repo and was lost. Making the tests reliable and quick comes first, so the refactors that follow can be checked cheaply.

## What Changes

- Database tests check only the rows they create: counts and lookups are scoped to each test's own fixture users and todos, so unrelated data in the database no longer changes the result.
- The release checks run the database tests on a database that already holds unrelated data, so a test that quietly depends on an empty database fails in CI, not later on someone's machine.
- Browser suites run in parallel from the repo: one production build, served once, with several Playwright workers. Today it's one dev server and one worker.
- The browser helper that waits out the brief duplicate header on first load is shared, and the board-style suite uses it. This removes the flake seen in the last full run.
- Fixed `waitForTimeout` pauses that only wait for the page to settle are replaced by waiting for the actual condition. Pauses that cover real app timers stay.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `releases`: the release's database tests run against a database that already holds unrelated data.

## Impact

- `supabase/tests/*.test.sql`: the failing files are comments, notes, notifications, shared_board_presentation, subtasks, todo_frames_rls, todo_sizes_rls and todos_rls. Other files are checked for the same patterns.
- New `supabase/noise.sql` data script (outside `supabase/tests/`, so it is not run as a test), plus one step in `.github/workflows/release.yml`.
- `playwright.config.ts`, `package.json` scripts, `e2e/local-session.ts` (shared helpers), and the e2e specs with settle-only pauses.
- No app code, schema or user-visible change.
