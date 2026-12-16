# todo-max

An experimental collaborative todo list. Next.js, React and Supabase (Postgres + auth).

## Prerequisites

- Node.js 22 or newer
- Docker, running (for local Supabase)

## Local setup

1. Install dependencies: `npm install`
2. Set up Google sign-in (see below). Everything except signing in works without it.
3. Start Supabase: `npx supabase start`
4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the publishable key printed by `npx supabase status`
5. Start the app: `npm run dev` and open http://localhost:3000

If port 3000 is taken, use `npm run dev -- -p 3100` and open http://localhost:3100. Sign-in is allowed to redirect to ports 3000 and 3100.

## Google sign-in

Google is the only sign-in method. Email sign-in is disabled.

1. In the [Google Cloud Console](https://console.cloud.google.com/auth/clients), create an OAuth client of type **Web application** (you will be asked to configure the consent screen first; add your Google accounts as test users).
2. Add these values to the client:
   - Authorized JavaScript origins: `http://localhost:3000` and `http://localhost:3100`
   - Authorized redirect URI: `http://127.0.0.1:54321/auth/v1/callback`
3. Create `supabase/.env.local` (git-ignored) with the client's credentials:
   ```
   SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=your-client-id
   SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=your-client-secret
   ```
4. Restart Supabase so it reads them: `npx supabase stop` then `npx supabase start`

Redirects back to the app (`http://localhost:<port>/auth/callback`) are allow-listed in `supabase/config.jsonc` under `auth.additional_redirect_urls`.

For a hosted Supabase project, enable Google and disable Email under Authentication > Providers, use that project's callback URL as the redirect URI in Google, and add your app's `/auth/callback` URL to the allowed redirect URLs.

## Database

Schema and row-level security policies live in `supabase/migrations/`.

- Create a migration: `npx supabase migration new <name> < /dev/null`, then edit the new file
- Rebuild the local database from the migrations (deletes local data): `npx supabase db reset`
- Run the database tests, including the two-user access tests: `npm run test:db`

## Checks

```sh
npm run lint
npm test          # unit tests
npm run test:db   # database tests, needs Supabase running
npm run build
```
