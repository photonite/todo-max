# Design

## Context

Greenfield repository, no application code. The author works with Next.js, React and Postgres, and wants the most efficient route to a working experiment. See proposal.md for scope. Two later changes build on this one: `add-todo-sharing` (a second user gets access to a todo, live progress) and `add-completion-notifications`.

## Goals / Non-Goals

**Goals:**
- Least custom infrastructure for auth and data.
- Authorization enforced in the database, so later sharing rules extend one place.
- A schema that sharing can extend without rewriting existing rows.

**Non-Goals:**
- Building any part of sharing, realtime or notifications ahead of their changes.
- Production hosting and CI.

## Decisions

### Next.js App Router with TypeScript
Server Components for reads, Server Actions for mutations. A separate API layer was considered and rejected: there is one client and it is this app. Tailwind for styling.

### Supabase for Postgres and auth
Provides Postgres, Google OAuth and (later) Realtime in one service. Alternative: plain Postgres + Drizzle + Auth.js + server-sent events, which gives more ownership but means building the auth wiring and the realtime channel ourselves.

Sessions use `@supabase/ssr` with cookies and a callback route for the OAuth code exchange. Server-side checks verify the user with Supabase and do not trust the unverified session cookie.

### Row-level security is the authorization boundary
RLS is enabled on `todos` with select/insert/update/delete policies keyed on `owner_id = auth.uid()`. The app queries with the user's session and never uses the service role key for user requests. Filtering only in application code was rejected: Supabase exposes the database API to the browser key, so app-level checks would be bypassable.

### Schema

`todos`:

| column | type | notes |
|---|---|---|
| `id` | uuid | primary key, generated |
| `owner_id` | uuid | not null, references `auth.users`, cascade delete |
| `title` | text | not null, check trimmed length 1..200 |
| `status` | text | not null, default `open`, check in (`open`, `done`) |
| `created_at` | timestamptz | not null, default `now()` |
| `updated_at` | timestamptz | not null, maintained on update |

`status` is text with a check constraint instead of a boolean or a Postgres enum: the sharing change adds `accepted` and `in_progress`, which is then a constraint change.

`description` and `due_date` are also on `todos`:

| column | type | notes |
|---|---|---|
| `description` | text | nullable, check length <= 2000; blank input is stored as null |
| `due_date` | date | nullable; `date` rather than `timestamptz` so the day does not shift across timezones |

`todo_pins`:

| column | type | notes |
|---|---|---|
| `user_id` | uuid | not null, references `auth.users`, cascade delete |
| `todo_id` | uuid | not null, references `todos`, cascade delete |
| `created_at` | timestamptz | not null, default `now()` |

Primary key is (`user_id`, `todo_id`). RLS limits select, insert and delete to `user_id = auth.uid()`, and insert also requires that the user can access the todo. A `pinned` boolean on `todos` was rejected: once a todo is shared, one person's pin would reorder the other's list.

No profiles table yet; nothing in this change displays other users.

### Migrations and tests
Schema and policies live in SQL migrations managed by the Supabase CLI. Vitest covers validation logic; database tests run against local Supabase with two users to prove the privacy requirement. Google sign-in itself is verified manually.

## Risks / Trade-offs

- [A wrong or missing RLS policy exposes todos] -> Two-user tests for every operation.
- [Google OAuth needs console setup and exact redirect URLs] -> Explicit setup task, documented in the README.
- [Coupling to Supabase] -> Accepted for an experiment; the data is ordinary Postgres.
- [Local Supabase requires Docker] -> Listed as a prerequisite; a hosted dev project is the fallback.
