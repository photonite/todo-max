## 1. Name in one place

- [x] 1.1 Add the brand module (name and slug) and use it for the page metadata title
- [x] 1.2 Pass the name into messages as `{app}` and replace "todo-max" in the en, es and ar messages
- [x] 1.3 Replace the hard-coded name in the login heading, footer and loading skeleton
- [x] 1.4 Replace the name in the privacy page title and body text, keeping the legal meaning
- [x] 1.5 Update tests that assert the old name
- [x] 1.6 Keep the phone header from overflowing now that the name cannot wrap

## 2. Mark and icon

- [x] 2.1 Draw the note mark without the checkmark and replace `icon.svg`
- [x] 2.2 Regenerate `apple-icon.png` from the new mark
- [x] 2.3 Use the same mark in the wordmark on the sign-in page and the invitation pages

## 3. Landing, invitation pages and emails

- [x] 3.1 Rewrite the landing copy around boards, notes and sharing (en, es, ar) and update the sign-in page layout
- [x] 3.6 Show a sample board on the landing page, built from the real card and people-tag components
- [x] 3.2 Show the name, mark and a one-line description on `/s/[token]` and `/board-invite/[token]`
- [x] 3.3 Update the email layout wordmark, sender name, subjects and footer, and rename the `cid` suffix to the slug
- [x] 3.4 Check old invitation links still open and show the new name
- [x] 3.7 Landing and invitation pages share one intro: sample board, what it is for, language links, color mode, and a small control to try the board's surface and color
- [x] 3.8 Invitation pages show what the invitation provides (todo: sender, title, details) above the intro
- [x] 3.9 Titles keep clear of a sticker on the top right corner, and pages set their direction from the language
- [x] 3.10 Board invitations say who shared and which board once the visitor may join: migration for the preview, database tests, and the page
- [x] 3.5 Show the mark in the email header as an attached image (the wordmark is text for now)

## 4. Docs and specs

- [x] 4.1 Rewrite the README around the new name and what the app is now
- [x] 4.2 Replace the old name in the text of the main specs (user-auth, appearance, email-design, invite-emails, google-contact-suggestions, public-pages)
- [x] 4.3 Update `.env.example` and the Supabase config comments that mention the old name

## 5. Preview and verification

- [x] 5.1 Run the quick checks and the affected end-to-end suites
- [ ] 5.2 Deploy a Vercel preview and rename the Vercel project to `papelito`
- [ ] 5.3 Review the preview on desktop and phone in light and dark, in en, es and ar
- [ ] 5.4 Have an Argentine speaker react to the name and the Spanish copy

## 6. After the name is confirmed (separate decision)

- [ ] 6.1 Choose and buy the domain, then set up redirects from the old address
- [ ] 6.2 Update the Google OAuth consent screen and submit it for verification
- [ ] 6.3 Update the email sender name and address
- [ ] 6.4 Rename the GitHub repository and the package name
