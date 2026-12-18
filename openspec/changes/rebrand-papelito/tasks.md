## 1. Name in one place

- [ ] 1.1 Add the brand module (name and slug) and use it for the page metadata title
- [ ] 1.2 Pass the name into messages as `{app}` and replace "todo-max" in the en, es and ar messages
- [ ] 1.3 Replace the hard-coded name in the login heading, footer and loading skeleton
- [ ] 1.4 Replace the name in the privacy page title and body text, keeping the legal meaning
- [ ] 1.5 Update tests that assert the old name

## 2. Mark and icon

- [ ] 2.1 Draw the note mark without the checkmark and replace `icon.svg`
- [ ] 2.2 Regenerate `apple-icon.png` from the new mark
- [ ] 2.3 Use the same mark in the wordmark on the sign-in page and in emails

## 3. Landing, invitation pages and emails

- [ ] 3.1 Rewrite the landing copy around boards, notes and sharing (en, es, ar) and update the sign-in page layout
- [ ] 3.2 Show the name, mark and a one-line description on `/s/[token]` and `/board-invite/[token]`
- [ ] 3.3 Update the email layout wordmark, sender name, subjects and footer, and rename the `cid` suffix to the slug
- [ ] 3.4 Check old invitation links still open and show the new name

## 4. Docs and specs

- [ ] 4.1 Rewrite the README around the new name and what the app is now
- [ ] 4.2 Replace the old name in the text of the main specs (user-auth, appearance, email-design, invite-emails, google-contact-suggestions, public-pages)
- [ ] 4.3 Update `.env.example` and the Supabase config comments that mention the old name

## 5. Preview and verification

- [ ] 5.1 Run the quick checks and the affected end-to-end suites
- [ ] 5.2 Deploy a Vercel preview and rename the Vercel project to `papelito`
- [ ] 5.3 Review the preview on desktop and phone in light and dark, in en, es and ar
- [ ] 5.4 Have an Argentine speaker react to the name and the Spanish copy

## 6. After the name is confirmed (separate decision)

- [ ] 6.1 Choose and buy the domain, then set up redirects from the old address
- [ ] 6.2 Update the Google OAuth consent screen and submit it for verification
- [ ] 6.3 Update the email sender name and address
- [ ] 6.4 Rename the GitHub repository and the package name
