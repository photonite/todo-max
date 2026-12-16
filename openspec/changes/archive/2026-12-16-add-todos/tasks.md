# Tasks

## 1. Project setup

- [x] 1.1 Scaffold Next.js (App Router, TypeScript, Tailwind, ESLint) in the repository root without overwriting `openspec/`; verify `npm run build` succeeds
- [x] 1.2 Add Vitest with a `npm test` script; verify it runs a placeholder test successfully
- [x] 1.3 Initialize the Supabase CLI and add `@supabase/supabase-js` and `@supabase/ssr`; verify `supabase start` brings up the local stack
- [x] 1.4 Add `.env.example`, git-ignore real env files, and document prerequisites and local startup in the README; verify the documented steps start the app

## 2. Database and access control

- [x] 2.1 Write the migration for the `todos` and `todo_pins` tables per design.md; verify `supabase db reset` applies it cleanly
- [x] 2.2 Enable RLS with owner-only select, insert, update and delete policies; verify with two-user database tests that user B cannot read, update or delete user A's todos, or insert a todo owned by A
- [x] 2.3 Enable RLS on `todo_pins` per design.md; verify with two-user database tests that user B cannot read, create or remove user A's pins or pin A's todos, and that deleting a todo removes its pins
- [x] 2.4 Document how to run migrations and database tests in the README; verify the documented commands run as written

## 3. Authentication

- [x] 3.1 Create a Google Cloud OAuth client (manual, by the project owner) and configure it in Supabase; document the steps and redirect URLs in the README; verify Google's consent screen opens from the local app
- [x] 3.2 Add server and browser Supabase clients, session refresh, and the OAuth callback route; verify signing in creates a session that survives a reload
- [x] 3.3 Build the sign-in page with "Continue with Google" as the only method; verify first and returning sign-in manually, and that cancelling at Google shows a retryable message
- [x] 3.4 Protect todo pages and Server Actions with a server-side user check; verify with tests that signed-out requests are redirected or rejected and return no todo data
- [x] 3.5 Add sign-out; verify that protected pages require signing in again afterwards

## 4. Todos

- [x] 4.1 Implement validation for title (trimmed, 1-200 characters), optional description (max 2000 characters) and optional due date (valid calendar day, past allowed); verify with unit tests for valid, empty, whitespace-only and too-long titles, too-long descriptions, and invalid and past dates
- [x] 4.2 Build the todo list, pinned first and then newest first, with status, description, due date and empty state; verify with tests for ordering with and without pins and manually for the empty state
- [x] 4.3 Implement create and edit for title, description and due date, including clearing the optional fields and validation messages; verify with tests that invalid input saves nothing and that cleared fields persist as empty
- [x] 4.4 Implement mark as done and reopen; verify with tests that both transitions persist
- [x] 4.5 Implement delete with a confirmation step; verify that confirming removes the todo and cancelling leaves it unchanged
- [x] 4.6 Implement pin and unpin; verify with tests that both persist after reload and that a done todo stays pinned

## 5. Integration

- [x] 5.1 Run lint, `npm test`, database tests and `npm run build`; verify all pass
- [x] 5.2 Walk through sign in, create (with and without description and due date), edit, pin, unpin, done, reopen, delete and sign out with two Google accounts; verify each account sees only its own todos
