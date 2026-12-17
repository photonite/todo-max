# Proposal

## Why

Vercel deploys the code the moment it reaches GitHub, but the database changes are pushed by hand. The code can therefore go live before the table it reads exists, which happened with the language setting, and a forgotten push would be found only when something breaks. Nothing is checked in between either: tests run on the developer's machine, not before a release.

## What Changes

- Every merge to `main` runs a release in GitHub Actions: tests first, then the database changes, then the deploy. Each step starts only if the one before it succeeded.
- Vercel stops deploying `main` by itself. The release asks for the deploy once the database is ready, so the order is guaranteed and not a matter of timing. Other branches keep their automatic preview deploys.
- The database changes are shown (a dry run) before they are applied, and the log keeps what was applied.
- A failed test or a failed migration leaves production on the previous version, running as before.
- The credentials live in the repository's secrets and nowhere in the code.

## Capabilities

### New Capabilities
- `releases`: how a change reaches production: what is checked, in which order the database and the code go out, and what happens when a step fails.

### Modified Capabilities

## Impact

- New: a GitHub Actions workflow for releases, and a `vercel.json` that switches off automatic deploys of `main`.
- Settings outside the code, done once by the owner: three repository secrets for the database and one for the Vercel deploy hook.
- No change to the app or the database schema.
- From then on, hand-pushing migrations is no longer part of shipping.
