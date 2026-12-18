## Why

The app began as a todo list and is now a place to keep personal and shared boards of sticky notes and todos, with roles, shared order and per-board looks. The name "todo-max", the checkmark icon and the copy still describe a task list, and the name is hard to say in Arabic and Spanish. The product needs a name and look that match what it has become.

## What Changes

- Rename the product to **Papelito** (Spanish for "little piece of paper") in every user-facing place and every language. The wordmark stays in Latin script in en, es and ar.
- Keep the name in one source so it can be swapped later without a hunt through messages, emails and pages.
- New mark: the sticky note without the checkmark, so the icon no longer says "checklist".
- Reposition the copy from "todo list" to "boards of notes and todos you share with people".
- Redesign the sign-in landing page, the invitation pages (`/s/[token]`, `/board-invite/[token]`) and the email layout around the new name and mark.
- Rewrite the README and the user-visible docs, and replace the old name in the main specs' text.
- Roll out **preview-first**: build on a branch and a Vercel preview on `papelito.vercel.app`. Nothing goes to `main` or production, no domain is bought, and the Google consent screen is not touched until the name is confirmed.
- Invitation pages say who shared and what once the visitor is signed in and allowed to join. For boards this needs a small migration to the invitation preview (board name, color and owner), with nothing shown before sign-in.
- Not in this change: buying a custom domain, renaming the GitHub repository, the Supabase project id, or the npm package name. Those follow once the name is confirmed.

## Capabilities

### New Capabilities
- `branding`: the product name, wordmark and mark, and where they must appear (pages, invitation pages, emails, tab title, messages), defined once.

### Modified Capabilities
- `public-pages`: the landing content describes boards of notes and todos, and the site icon is the new mark without a checkmark.

## Impact

- Code: `src/app/layout.tsx`, `src/app/login/page.tsx`, `src/app/_components/footer.tsx` and `skeleton.tsx`, `src/app/s/[token]`, `src/app/board-invite/[token]`, `src/app/privacy/page.tsx`, `src/lib/email/layout.ts` (wordmark and `cid` suffix), `src/app/icon.svg`, `src/app/apple-icon.png`, and the en/es/ar messages.
- Database: one migration (`get_board_share_preview` also returns the board's name, color and owner to a person who may join) and its tests. It runs on production when this reaches `main`.
- Docs and specs: `README.md`, and name mentions in six main specs.
- Outside the repo, later: Vercel project name, Google OAuth consent screen (re-verification), email sender name, domain.
- Risks: a rolling-paper brand called "Papelito" exists in Brazil, "papelito" is also slang for a drug wrap in parts of Latin America, and the app Papelzinho has a near-identical name. See design.
