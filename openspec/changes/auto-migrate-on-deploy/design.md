# Design

## Context

Production is a Vercel project fed by GitHub pushes and a hosted Supabase database. Migrations are SQL files in `supabase/migrations`, pushed by hand with the Supabase CLI. The project has no CI. The local checks (types, lint, unit tests, database tests) exist as commands, the browser suites live outside the repository. So far every migration has only added things, which is why the code arriving first has been harmless, but a rename or a drop would break the running app. See proposal.md for the motivation.

## Goals / Non-Goals

**Goals:**
- The order is guaranteed: tests, then migration, then deploy.
- A failure at any step leaves production as it was.
- One file of configuration in the repository, no knowledge kept only in someone's head.

**Non-Goals:**
- Browser (end to end) suites in the release: they need a local database stack and take minutes, and stay a local check.
- Rolling a migration back. A bad migration is fixed forward with a new one.
- Database branches for previews, or a guard that stops destructive statements. Both are worth a later change.

## Decisions

- **One workflow, three jobs in a chain** (`test`, `migrate`, `deploy`), each needing the previous. It runs on pushes to `main` and can be started by hand. A `concurrency` group serializes releases without cancelling one that is running, so a migration is never interrupted halfway.
- **Tests in the release are the unit tests, the type check, lint and the database tests.** The database tests start the local stack, which the hosted runners can do. They are the ones that protect a migration.
- **The migration job uses the Supabase CLI that the repository already pins**, installed with `npm ci`, so CI and the developer run the same version. It links the project, prints a dry run, then pushes. The project ref is not a secret and sits in the workflow file. The access token and the database password are secrets.
- **The deploy is a Vercel deploy hook called with `curl`** after the migration succeeded. A hook builds the latest commit of the branch it was created for, which with serialized releases is the commit being released.
- **Vercel's own deploy of `main` is switched off in `vercel.json`** (`git.deploymentEnabled`), so it is visible and reviewed in the repository and not a dashboard setting. Other branches keep their previews. The alternative, an ignored build step, would still start builds and hide the reason.
- **A secrets check runs first in each job that needs them**, so an empty secret stops the release with its name and not with an unrelated error from the CLI.
- **Environment protection is left off for now.** An approval step before the migration is a one-line change later if wanted.

## Risks / Trade-offs

- A migration that succeeds followed by a deploy that fails leaves the database ahead of the code. This is the same state the old order produced, and the additive migrations so far tolerate it. The release can be run again by hand.
- The deploy hook URL is a bearer secret: anyone who has it can trigger a deploy. It is stored as a repository secret and can be regenerated in Vercel.
- Turning off Vercel's deploy for `main` means that a broken workflow stops all deploys of `main`, including hotfixes. The workflow can be started by hand, and removing the line from `vercel.json` restores the old behavior.
- Tests run once more in the release than on a pull request would, which adds a few minutes to each release.

## Open Questions

- Is an approval step before touching production wanted, given that one person owns it? Assumed no.
