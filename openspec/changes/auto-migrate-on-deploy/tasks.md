# Tasks

## 1. Take over the deploy

- [x] 1.1 Add `vercel.json` that switches off Vercel's automatic deploy of `main` and leaves other branches as they are
- [x] 1.2 Document, in the README, how a release works and how to start one by hand

## 2. The release workflow

- [x] 2.1 Add the workflow with a `test` job: install, type check, lint, unit tests and the database tests on the local stack
- [x] 2.2 Add the `migrate` job: check the secrets, link the production project, print the dry run, push, and print the migration list
- [x] 2.3 Add the `deploy` job: check the secret and call the Vercel deploy hook, failing when it does not answer with success
- [x] 2.4 Run releases one at a time, never cancelling one that is running, and allow starting one by hand
- [x] 2.5 Make sure pull requests and other branches never run the migrate or deploy jobs

## 3. Setup by the owner

- [x] 3.1 Create the Supabase access token and add it, with the production database password, as repository secrets
- [x] 3.2 Create a deploy hook for `main` in Vercel and add its URL as a repository secret

## 4. Prove it

- [ ] 4.1 Run a release with no new migration and confirm it deploys
- [ ] 4.2 Run a release with a new additive migration and confirm the order in the log: migration applied, then deploy
- [ ] 4.3 Break a test on a throwaway branch and confirm nothing is migrated or deployed
- [ ] 4.4 Run `openspec validate auto-migrate-on-deploy --strict`
