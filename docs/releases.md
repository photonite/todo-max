# Releases

Merging to `main` starts the **Release** workflow (`.github/workflows/release.yml`): tests, then production database migrations, then the Vercel deploy. Each step runs only if the previous one succeeded, so the database is always ready before the code that needs it. `vercel.json` turns off Vercel's own deploy of `main`; other branches still get preview deploys. Pull requests never touch production.

One-time setup, as repository secrets in GitHub (Settings, Secrets and variables, Actions):

- `SUPABASE_ACCESS_TOKEN`: a personal access token from the Supabase dashboard (Account, Access Tokens)
- `SUPABASE_DB_PASSWORD`: the production database password
- `VERCEL_DEPLOY_HOOK_URL`: a deploy hook for the `main` branch (Vercel project, Settings, Git, Deploy Hooks)

To run a release by hand, open the Actions tab, choose **Release** and **Run workflow**. A bad migration is fixed forward with a new migration; there is no rollback.
