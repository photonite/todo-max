# Development

## Database

Schema and row-level security policies live in `supabase/migrations/`.

- Create a migration: `npx supabase migration new <name> < /dev/null`, then edit the new file
- Rebuild the local database from the migrations (deletes local data): `npx supabase db reset`
- Apply new migrations to your local database, keeping its data: `npx supabase migration up`
- Run the database tests, including the access tests: `npm run test:db`. Each test checks only the rows it makes, so they pass on a local database that holds other data. To check a new test stays that way, load some other people's data first with `npm run test:db:noise` (CI does this on every release).

## Checks

```sh
npm run lint
npm test          # unit tests
npm run test:db   # database tests, needs Supabase running
npm run build
npx playwright test e2e/notes.spec.ts   # one browser suite while working: dev server, one worker
npm run test:e2e:full                   # every browser suite before a commit: one production build, four workers
```

The browser suites read `.env.local`, which must point at the local Supabase. They make their own throwaway users, so they need no signed-in session.
