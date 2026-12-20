# Releases

Merging to `main` starts the **Release** workflow (`.github/workflows/release.yml`): tests, then production database migrations, then the Vercel deploy. Each step runs only if the previous one succeeded, so the database is always ready before the code that needs it. `vercel.json` turns off Vercel's own deploy of `main`; other branches still get preview deploys.

## Shared staging database for previews

On the Supabase Free plan, use a second Supabase project for staging. It isolates previews from production, but all PR previews share its data and schema: a migration from one PR can break another. Coordinate schema changes and use only test data. Free projects may pause after inactivity, and Supabase limits the number of active free projects.

1. Create a separate staging project in the Supabase dashboard. Do not copy production data or use production credentials.
2. Apply the repository's migrations to staging. From a checkout containing the desired migrations, replace `<staging-project-ref>` below with the staging project's ref. Check the dry-run output and target carefully before applying; never substitute the production ref. Repeat as needed when testing schema changes.

   ```sh
   npx supabase db push --remote=<staging-project-ref> --dry-run
   npx supabase db push --remote=<staging-project-ref> --yes
   ```

3. In Vercel's `papelito` project, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for **Preview** using the staging project's URL and publishable key. Set `SUPABASE_SECRET_KEY` for **Preview** to the staging secret key if testing notification sending; keep it secret and server-side. Leave Production variables pointing only at production. Redeploy a preview after changing the variables.
4. Configure Google sign-in in the staging Supabase project's Auth settings with a separate Google OAuth client. Add the staging project's exact Supabase Auth callback to the Google client and add `https://papelito-*-photonites-projects.vercel.app/auth/callback` to the staging Auth redirect allowlist. See [Google setup](google-setup.md).
5. Disable production email credentials and notification secrets in Preview. If testing email, use separate test SMTP credentials, a preview-specific `APP_URL`, and a separate notification secret. Never send preview invitations or notifications using production settings.

One-time setup, as repository secrets in GitHub (Settings, Secrets and variables, Actions):

- `SUPABASE_ACCESS_TOKEN`: a personal access token from the Supabase dashboard (Account, Access Tokens)
- `SUPABASE_DB_PASSWORD`: the production database password
- `VERCEL_DEPLOY_HOOK_URL`: a deploy hook for the `main` branch (Vercel project, Settings, Git, Deploy Hooks)

To run a release by hand, open the Actions tab, choose **Release** and **Run workflow**. A bad migration is fixed forward with a new migration; there is no rollback.
