# Design

## Context

- CI (`release.yml`) runs tsc, lint, unit tests and `npm run test:db` on a freshly started local Supabase. No browser suite runs in CI.
- Every pgTAP file already wraps its work in `begin … rollback`, so tests don't leave rows behind. They break when other rows already exist, in two ways:
  - **Whole-table assertions run as an admin role**, e.g. `select count(*) from public.todo_frames` expects `3`, and `notifications.test.sql` labels every recipient it doesn't recognise as `mia`, so other people's notifications show up in its result.
  - **Fixture lookup by title**: `pg_temp.id('trip')` finds a todo by its title. A local todo also called "trip" makes it pick the wrong row, and `replace_todo_link` then refuses with "not allowed".
- Browser specs create throwaway users with unique stamps and delete them afterwards (all 16 specs that create users also delete them), so they can already run side by side.
- `playwright.config.ts` runs `next dev` on port 3100 with `workers: 1`. A full run took 5.2 minutes on 2026-12-24.

## Goals / Non-Goals

**Goals:**
- Database tests give the same result on a fresh database and on a full one.
- CI catches a new test that depends on an empty database.
- A full browser run takes about half of today's time, using a setup that lives in the repo.

**Non-Goals:**
- Running browser suites in CI. It's worth doing, but it needs secrets and a running app in the workflow, so it belongs in its own change.
- Removing browser checks that pgTAP already covers. That's a product call about coverage, and it stays open.
- Shortening the waits that cover real app timers, such as activity grouping and email delay.

## Decisions

**Scope assertions to fixtures, not reset the database.**
Each failing assertion gets a filter on the test's own users or todos, e.g. `where todo_id in (select id from public.todos where owner_id = any(pg_temp.fixture_users()))`. Title lookups become lookups by owner and title.
- Rejected: `supabase db reset` before each run. It wipes the developer's local data, and the tests stay fragile.
- Rejected: a separate test database. The tests insert into `auth.users`, and only the main database has the auth schema.

**Noise data in CI, outside the tests folder.**
`supabase/noise.sql` inserts a small set of other people's rows: two users, todos titled like the fixtures (`trip`, `A todo`), boards, comments, frames, sizes and notifications. CI runs it with `psql` between "Start local Supabase" and `test:db`. It lives outside `supabase/tests/` because `supabase test db` runs every `.sql` file there as a test. The noise data has fixed ids, so running it twice is harmless (`on conflict do nothing`).
- Rejected: adding noise inside each test. That only covers the tables someone remembered to add it for.

**One production build, one server, several workers.**
- A new `test:e2e:full` script runs `next build`, then Playwright with `webServer` running `next start` on its own port, `workers: 4` and `fullyParallel: false`, so the tests inside one file still run in order.
- The existing dev-server setup stays as the default, for running a single suite while working.
- The choice between the two goes through an env var (`E2E_PROD=1`) read in `playwright.config.ts`. That keeps one config file.
- Rejected: one server per suite. That was the lost script's approach, and it's heavier than needed now that every spec uses unique users.

**One retry in the parallel run, reported as flaky.**
With 4 workers on a busy machine, a few timing-sensitive tests lose a race now and then: drag and drop in notes, the caret in inline-edit, the slow-load chip in loading-indicator, and the refresh in board-search. They fail in a different test each time, and fewer workers didn't help. `retries: 1` applies in parallel mode only. Playwright reports a test that passes on retry as "flaky", so it stays visible, and the single-suite dev setup keeps no retries.
- Rejected for now: hardening each timing test in this change. That's real work, done as a follow-up.
- Rejected: 2 workers. It's slower, and not proven to be steadier.

**Shared first-load helper.** `waitForSingleHeader(page)` goes into `e2e/local-session.ts`. It's the same wait the batch-card-actions spec does inline (on its branch, not yet on main), and the board-style spec calls it after each reload.

## Risks / Trade-offs

- [Parallel workers expose hidden coupling between specs, e.g. global settings or a shared fixed email] → Run the full set 3 times in parallel before calling it done. Any spec that fails only in parallel gets its shared data made unique, not marked serial.
- [The noise data goes stale as tables are added] → The spec requirement covers it, and the tasks add a note at the top of `noise.sql` asking new tables with RLS tests to add a row there.
- [A production build hides dev-only errors] → The dev-server setup stays the default for working on a single suite.

## Migration Plan

This changes tests and CI only. Rollback is reverting the commit. The release workflow change is one extra step, which is dropped if it misbehaves.
