# Papelito

Papelito (Spanish for "little piece of paper") is a place for boards of sticky notes and todos. Keep boards to yourself or share them with the people you choose, and make each one look the way you like. It speaks English, Spanish and Arabic.

Built with Next.js, React and Supabase (Postgres + auth).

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

If Google reports `redirect_uri_mismatch`, add the exact `redirect_uri` from the error's request details to the Google client's authorized redirect URIs. This is the Supabase callback, not the app's `/auth/callback`; also check that Supabase is using that client's credentials.

For a hosted Supabase project, enable Google and disable Email under Authentication > Providers, use that project's callback URL as the redirect URI in Google, and add your app's `/auth/callback` URL to the allowed redirect URLs.

## The board

A board holds notes and todos, drawn as sticky notes. Press **+** to add one, and pick its color and paper on the note as you write it. Tap a note to open it, tick it to finish it (**Undo** is there for a few seconds), and find finished ones under **Done**. Light and dark mode are in the menu behind your photo, top right.

On a shared todo, the owner picks how the note looks and everyone sees the same.

Each note has an **Activity** section: who created, renamed, joined, started, finished or left it, and when. Everyone on the todo sees the same activity, including from before they joined, except that the addresses you invite are shown only to you.

A note can have **subtasks**, and those can have their own. A subtask is a todo like any other: it opens as a note, with its own description, comments, activity and due date. It shows as a line inside the note it belongs to and stays off the board unless you pin it. A note can be ticked done once all its subtasks are. Everyone on a note is on everything under it. You can also invite someone to a single subtask: they see it and what is under it, and nothing above it.

Any todo or subtask can be **assigned** to one or more of the people on it, or to nobody. Assigning doesn't lock it: anyone on it can still tick it done.

Everyone on a note can **comment** on it, in the same timeline as the activity. New comments notify the others in the app, grouped per note, and by email once until they have looked. A small set of emoji is drawn by hand, from [OpenMoji](https://openmoji.org) (CC BY-SA 4.0, see `public/emoji/LICENSE.txt`).

The privacy policy is at `/privacy`. Its contact address is a placeholder (`CONTACT` in `src/app/privacy/page.tsx`): fill it in before deploying.

## Shared boards

A board can be **shared**. Open a board's panel (click its title, or the people on it) and use the **Sharing** tab: invite someone by email or with a reusable link, and the board becomes shared. Everyone on it sees its notes together, with the people hanging as name tags above them: the owner first (crown), admins with a shield, and you in a warmer paper.

- **Roles.** The owner and **admins** can invite and remove people, turn the invite link on, replace it or turn it off, rename and restyle the board, and choose the options below. Admins are made and unmade in the members list. **Members** can add, change and remove their own notes and use the board. Anyone but the owner can **leave** the board. Removing someone or turning off a link ends access that came only from the board.
- **Notes on a shared board.** A new note made on the board is on it right away. An existing note you own or are on can be added from its **Boards** button, after a warning that everyone on the board will see it and what is under it. Taking a note off a board is for its owner and the board's owner and admins. Only a note's owner deletes it.
- **Access is the board's.** People get a note through the board, not through the todo's own people: nobody is added to the note, its status and activity are unchanged, and anyone who had access some other way keeps it. A note can also stay on your own boards.
- **Order and looks.** Owners and admins can turn on **Same order for everyone** and **Same frames and sizes for everyone**, both off by default. With the first, pins and the custom order are the board's, and pinning shows in the note's activity. With the second, frames and sizes are the board's, and a new note starts with the ones it was made with. Turning an option off brings back everyone's own order or looks. Sort choice and filters are always your own, and a note's color and paper are always the note's.

## Attachments

A todo or subtask can hold links: press 📎 in the comment box and paste one. To also offer **From Drive**, in the Google Cloud project that owns `NEXT_PUBLIC_GOOGLE_CLIENT_ID`:

1. Enable the **Google Picker API** (APIs & Services → Library).
2. Create an **API key** (APIs & Services → Credentials). Restrict it to the Picker API and to your websites (`http://localhost:3100/*` locally), since it is visible in the browser. Put it in `.env.local` as `NEXT_PUBLIC_GOOGLE_PICKER_API_KEY`.
3. Put the project **number** (shown on the project's dashboard) in `NEXT_PUBLIC_GOOGLE_APP_ID`.
4. Add the scope `https://www.googleapis.com/auth/drive.file` to the OAuth consent screen.
5. Restart `npm run dev`.

Without these, attaching by link works and the Drive button is hidden.

## Sharing a todo

Open one of your todos and click your photo under the description. The photos there are everyone on the todo. There are two ways to add people, and you can use both on the same todo:

- **Invite by email.** Type one or more Google addresses. Each gets their own invitation, which only that address can accept.
- **Invite link.** Press **Create link** and send it to whoever you like. Anyone with it can join until you press **Turn off**. It is shown once; **Get a new link** replaces it.

Everyone on a todo can see each other's names, edit the description, and tick it done or reopen it. Only the owner renames or deletes it, and adds or removes people. Someone you remove can't come back through the link, only through a new invite. Anyone else can **Leave** by themselves.

To try it locally you need two or three Google accounts (added as test users on the OAuth consent screen):

1. Sign in as the first account and create a todo with the **+** button. Open it, click your photo, then **Create link**, and copy the link.
2. Open the link in a private window, press **Continue with Google** and sign in as the second account.
3. Press **Accept**. The todo appears in the second account's list, and their name appears in the first.
4. Keep both windows open and open the todo in both. Press **Start**, edit the description, or tick the todo as done in one, and the other updates by itself.
5. As the first account, click your photo and remove the second. The todo leaves their list, and if they have it open they see that it isn't available.

## Notifications

When someone acts on a todo you share with them, the other person sees a notification in the app. Three events also send an email: a todo you shared was finished, your invite was declined, and a todo you accepted was reopened. Emails wait 30 seconds and are skipped if they stopped being true or were read in the app first. A notification opens its todo, both in the app and from the link in its email.

In-app notifications need no setup. To see the emails locally:

1. Add the variables from the "Notification emails" section of `.env.example` to your `.env.local`. Set `NOTIFICATIONS_SECRET` to any long random string, `SUPABASE_SECRET_KEY` to the secret key printed by `npx supabase status`, and `APP_URL` to the address you open the app at.
2. Restart Supabase so it exposes the test inbox's SMTP port: `npx supabase stop` then `npx supabase start`. Your data is kept.
3. Restart `npm run dev`. It checks for due emails every 5 seconds.
4. Have the other account finish a todo you shared, don't open the notification, and after about 30 seconds look in the test inbox at http://127.0.0.1:54324. No mail leaves your machine.

### Invitation emails

When you share a todo with a specific person, Papelito can email them the invitation. It uses the same settings as above, so once notification emails work locally, invitations do too: open a todo, click your photo, enter an address, press **Invite** and look in the test inbox. Invitations are sent immediately and don't need the scheduler.

The email contains your name and the link, nothing about the todo. Each user can send 20 in any 24 hours, counting failed attempts. Without `SMTP_URL`, `MAIL_FROM` and `APP_URL` the app gives you the link to send yourself.

### Google contacts

When inviting someone, Papelito can search your Google contacts. It asks for access only when you press **Search my Google contacts**, and the browser talks to Google directly: contacts and the access token never reach the server. The option is hidden unless `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set.

To try it locally, in the Google Cloud project you use for sign-in:

1. Enable the [People API](https://console.cloud.google.com/apis/library/people.googleapis.com).
2. Under [Data access](https://console.cloud.google.com/auth/scopes), add the scopes `https://www.googleapis.com/auth/contacts.readonly` and `https://www.googleapis.com/auth/contacts.other.readonly`.
3. Under [Audience](https://console.cloud.google.com/auth/audience), make sure your Google account is a test user.
4. On your OAuth client, check that the address you open the app at (such as `http://localhost:3100`) is an authorized JavaScript origin.
5. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `.env.local` to the client's ID and restart `npm run dev`.

Before a public launch: both scopes are *sensitive*, so Google has to verify the app first. That takes a privacy policy, a verified domain and a review of the consent screen. Until then only test users can use it without warnings.

### When deploying

- Point `SMTP_URL` at a real provider (for Resend: `smtps://resend:<api key>@smtp.resend.com:465`) and set `MAIL_FROM` to an address on a domain verified with it, and `APP_URL` to the public URL.
- Have a scheduler call `POST /api/notifications/send` every 15–30 seconds with the header `Authorization: Bearer <NOTIFICATIONS_SECRET>`. The built-in interval only runs in development.

## Releases

Merging to `main` starts the **Release** workflow (`.github/workflows/release.yml`): tests, then production database migrations, then the Vercel deploy. Each step runs only if the previous one succeeded, so the database is always ready before the code that needs it. `vercel.json` turns off Vercel's own deploy of `main`; other branches still get preview deploys. Pull requests never touch production.

One-time setup, as repository secrets in GitHub (Settings, Secrets and variables, Actions):

- `SUPABASE_ACCESS_TOKEN`: a personal access token from the Supabase dashboard (Account, Access Tokens)
- `SUPABASE_DB_PASSWORD`: the production database password
- `VERCEL_DEPLOY_HOOK_URL`: a deploy hook for the `main` branch (Vercel project, Settings, Git, Deploy Hooks)

To run a release by hand, open the Actions tab, choose **Release** and **Run workflow**. A bad migration is fixed forward with a new migration; there is no rollback.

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
