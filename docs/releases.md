# Releases

Merging to `main` starts the **Release** workflow (`.github/workflows/release.yml`): tests, then production database migrations, then the Vercel deploy. Each step runs only if the previous one succeeded, so the database is always ready before the code that needs it. `vercel.json` turns off Vercel's own deploy of `main`; other branches still get preview deploys. Pull requests never touch production.

## Isolated databases for pull requests

Vercel preview deployments must use Supabase Preview Branches, not the production project's API keys. The `papelito` Vercel project currently targets the same Supabase URL and keys at both Production and Preview, so those environments share a database until the setup below is complete. Finish it before using a PR preview with real data.

1. In the Supabase production project's **Integrations → GitHub Integration**, connect `photonite/todo-max` with working directory `.` and enable automatic preview branches for all pull requests (do not limit branch creation to changes under `supabase/`). Keep **Deploy to production** disabled: the Release workflow above owns production migrations.
2. In the Supabase organization's **Integrations**, install the Vercel integration and connect the production Supabase project to the `papelito` Vercel project for the **Preview** environment. This lets Supabase create an isolated, data-less branch per PR and supply that branch's API URL and keys to its Vercel preview. Do not copy production data into preview branches.
3. In Vercel's `papelito` project environment variables, remove the **Preview** target from manually managed `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` variables, keeping their Production targets. Let the Supabase integration provide the corresponding branch-specific Preview values. Then redeploy an existing preview or open a PR to verify it uses a non-production Supabase URL.
4. The preview redirect allowlist is in `supabase/config.jsonc`. The GitHub integration applies it to preview branches. Keep the production project's Site URL set to the canonical production URL; the app sends OAuth users back to the preview's own callback URL.

Preview branches incur Supabase usage charges while they exist; branching compute is not covered by the spend cap. Review the organization's Supabase usage and remove stale branches.

**Google sign-in needs extra setup.** Google OAuth requires the exact Supabase Auth callback URL for each branch, while PR branches are temporary. Add each branch's callback URL to the Google OAuth client's authorized redirect URIs if you need sign-in in previews. If that is not practical, use a persistent staging Supabase project with its own Google OAuth client for authenticated preview testing; do not point previews at production.

One-time setup, as repository secrets in GitHub (Settings, Secrets and variables, Actions):

- `SUPABASE_ACCESS_TOKEN`: a personal access token from the Supabase dashboard (Account, Access Tokens)
- `SUPABASE_DB_PASSWORD`: the production database password
- `VERCEL_DEPLOY_HOOK_URL`: a deploy hook for the `main` branch (Vercel project, Settings, Git, Deploy Hooks)

To run a release by hand, open the Actions tab, choose **Release** and **Run workflow**. A bad migration is fixed forward with a new migration; there is no rollback.
