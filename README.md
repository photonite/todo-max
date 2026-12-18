<p align="center">
  <img src="src/app/icon.svg" alt="The Papelito logo: a smiling yellow sticky note with a red pin" width="112">
</p>

<h1 align="center">Papelito</h1>

Papelito (Spanish for "little piece of paper") is a place for boards of sticky notes and todos. Keep boards to yourself or share them with the people you choose, and make each one look the way you like. It speaks English, Spanish and Arabic.

Built with Next.js, React and Supabase (Postgres + auth).

## Prerequisites

- Node.js 22 or newer
- Docker, running (for local Supabase)

## Local setup

1. Install dependencies: `npm install`
2. Set up Google sign-in: see [Google setup](docs/google-setup.md). Everything except signing in works without it.
3. Start Supabase: `npx supabase start`
4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the publishable key printed by `npx supabase status`
5. Start the app: `npm run dev` and open http://localhost:3000

If port 3000 is taken, use `npm run dev -- -p 3100` and open http://localhost:3100. Sign-in is allowed to redirect to ports 3000 and 3100.

## What it does

- **Boards of notes and todos.** Press **+** to add a note, pick its color, paper and frame, tick it to finish it. Notes can have subtasks, comments, assignees and attachments.
- **Shared boards.** Invite people by email or with a link, with owner, admin and member roles. Everyone sees the same notes.
- **Shared todos.** Share a single todo, or a subtask, with the people you choose.
- **Notifications.** In the app, and by email for a few events. A board's owner hears when people join or leave, and an invited person can join from the notification.

[Using Papelito](docs/features.md) describes each of these and how to try sharing locally.

## Docs

| | |
|---|---|
| [Using Papelito](docs/features.md) | Boards, shared boards, sharing a todo |
| [Google setup](docs/google-setup.md) | Sign-in, attaching from Drive, contact suggestions |
| [Notifications and email](docs/notifications.md) | In-app and email notifications, invitation emails, mail in production |
| [Releases](docs/releases.md) | The release workflow and its secrets |
| [Development](docs/development.md) | Database migrations and checks |

## Before deploying

The privacy policy is at `/privacy`. Its contact address is a placeholder (`CONTACT` in `src/app/privacy/page.tsx`): fill it in first. The product name is set in one place, `src/lib/brand.ts`.

## Checks

```sh
npm run lint
npm test          # unit tests
npm run test:db   # database tests, needs Supabase running
npm run build
```

More in [Development](docs/development.md).
