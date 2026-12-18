# Development

## Database

Schema and row-level security policies live in `supabase/migrations/`.

- Create a migration: `npx supabase migration new <name> < /dev/null`, then edit the new file
- Rebuild the local database from the migrations (deletes local data): `npx supabase db reset`
- Apply new migrations to your local database, keeping its data: `npx supabase migration up`
- Run the database tests, including the access tests: `npm run test:db`. They expect a database with no todos in it.

## Checks

```sh
npm run lint
npm test          # unit tests
npm run test:db   # database tests, needs Supabase running
npm run build
PLAYWRIGHT_STORAGE_STATE=path/to/state.json npm run test:e2e # browser tests, needs an authenticated Playwright session
```
