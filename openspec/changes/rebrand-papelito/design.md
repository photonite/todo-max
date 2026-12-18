## Context

The name "todo-max" appears in about 20 files: the page title, login heading, footer, loading skeleton, privacy page, en/es/ar messages (pitch, privacy, email subjects and footer), the email layout and its `cid` suffix, the README and six main specs. The icon is a yellow sticky note with a checkmark. The app is deployed on Vercel; production is migrated by pushing to `main`.

## Decisions

**D1. Name: Papelito.** Chosen for its warmth and because it names the object (a small piece of paper) in the language the app leans on. Known risks, accepted for the test phase:
- A Brazilian rolling-paper brand uses the name, so searches will mix results.
- "Papelito" is slang for a drug wrap in parts of Latin America; confirm with an Argentine speaker.
- The app Papelzinho (Portuguese) is nearly identical.
Fallbacks if the preview feels wrong: Fijate, Anota, Recado.

**D2. One source for the name.** Add a small module (for example `src/lib/brand.ts`) exporting the name and an identifier-safe slug. Messages take the name as an interpolation value (`{app}`) so en/es/ar never hard-code it. The email `cid` suffix uses the slug. Renaming later is then one edit plus a rebuild.

**D3. Logo.** A smiling yellow sticky note with an orange header band and a curled corner, pinned with a red pin, with a blue and a pink note stacked behind it (the same three colors as the sign-in page). It follows the reference the user supplied, minus its checkmark: the smile stays, the check goes, so the mark does not read as a todo list. The favicon's viewBox is cropped to the drawing so it fills a tab. The wordmark is the mark beside the name in the existing hand font. Tab, apple-touch icon and the sign-in and invitation pages draw the same shape; emails keep a text wordmark for now (see tasks).

**D4. Preview-first rollout.** Work on a branch, deploy a Vercel preview, and use `papelito.vercel.app` by renaming the Vercel project. No push to `main`, no new domain, no migration. Production keeps the old name until the name is confirmed.

**D5. What waits for confirmation.**
- Custom domain (`.io` or `.co` looked free; `.app` and `.com` are taken). Invitation links are token-based, so old links keep working when the domain changes if the old one keeps redirecting.
- Google OAuth consent screen: the app name change triggers re-verification, so submit it only once.
- Sender name and address for emails, GitHub repository, `package.json` name, Supabase `project_id`.

**D6. Positioning copy.** From "a todo list" to "boards of notes and todos you keep for yourself and share with people". Final taglines for en/es/ar are drafted in the tasks and reviewed by the user.

**D7. Invitation pages say who shared and what.** A todo invitation already returns sender, title, description and due date to a signed-in visitor. A board invitation returned only a state, so a migration (`20261219200000_board_invitation_details.sql`) makes `get_board_share_preview` also return the board's name and color and the owner's name and photo, in the `available` state only (signed in, and allowed by the invitation or link). Signed-out, wrong-account, member and unavailable states still carry nothing. An invitation does not record who sent it, so the board's owner is named. This reverses the earlier rule that the preview reveals no board details; the database tests are updated to the new rule. It runs on production when this reaches `main`.

**D8. Sample board from the app's own parts.** The landing and invitation pages show the real card and people-tag components, made inert, on a cork surface the visitor can restyle. Sticker frames keep to the right corner and a title gets right padding so it never runs under one, which also fixes real Arabic cards.

## Risks / Trade-offs

- The Google consent screen keeps showing the old name until it is changed, so the preview is only partly rebranded at sign-in.
- Search visibility starts low and the rolling-paper results will compete.
- A rename of messages in three languages needs a native read, especially the Arabic text around a Latin-script name.
- Some existing tests assert the old name; they are updated with the rename.

## Open Questions

- Final tagline wording in en/es/ar.
- Whether to show the mark in emails as an attached image.
- Whether to ship the preview to a few people before choosing a domain.
