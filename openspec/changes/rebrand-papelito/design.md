## Context

The name "todo-max" appears in about 20 files: the page title, login heading, footer, loading skeleton, privacy page, en/es/ar messages (pitch, privacy, email subjects and footer), the email layout and its `cid` suffix, the README and six main specs. The icon is a yellow sticky note with a checkmark. The app is deployed on Vercel; production is migrated by pushing to `main`.

## Decisions

**D1. Name: Papelito.** Chosen for its warmth and because it names the object (a small piece of paper) in the language the app leans on. Known risks, accepted for the test phase:
- A Brazilian rolling-paper brand uses the name, so searches will mix results.
- "Papelito" is slang for a drug wrap in parts of Latin America; confirm with an Argentine speaker.
- The app Papelzinho (Portuguese) is nearly identical.
Fallbacks if the preview feels wrong: Fijate, Anota, Recado.

**D2. One source for the name.** Add a small module (for example `src/lib/brand.ts`) exporting the name and an identifier-safe slug. Messages take the name as an interpolation value (`{app}`) so en/es/ar never hard-code it. The email `cid` suffix uses the slug. Renaming later is then one edit plus a rebuild.

**D3. Logo.** Keep the sticky note, drop the checkmark. A folded corner and a pin or tack tab are the options; final art is the user's call. The wordmark is text in the existing hand font, so it works before any custom artwork exists. Tab, apple-touch and email use the same mark.

**D4. Preview-first rollout.** Work on a branch, deploy a Vercel preview, and use `papelito.vercel.app` by renaming the Vercel project. No push to `main`, no new domain, no migration. Production keeps the old name until the name is confirmed.

**D5. What waits for confirmation.**
- Custom domain (`.io` or `.co` looked free; `.app` and `.com` are taken). Invitation links are token-based, so old links keep working when the domain changes if the old one keeps redirecting.
- Google OAuth consent screen: the app name change triggers re-verification, so submit it only once.
- Sender name and address for emails, GitHub repository, `package.json` name, Supabase `project_id`.

**D6. Positioning copy.** From "a todo list" to "boards of notes and todos you keep for yourself and share with people". Final taglines for en/es/ar are drafted in the tasks and reviewed by the user.

## Risks / Trade-offs

- The Google consent screen keeps showing the old name until it is changed, so the preview is only partly rebranded at sign-in.
- Search visibility starts low and the rolling-paper results will compete.
- A rename of messages in three languages needs a native read, especially the Arabic text around a Latin-script name.
- Some existing tests assert the old name; they are updated with the rename.

## Open Questions

- Final tagline wording in en/es/ar.
- Logo direction: fold only, or note with a pin.
- Whether to ship the preview to a few people before choosing a domain.
