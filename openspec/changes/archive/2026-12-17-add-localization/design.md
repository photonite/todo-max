# Design

## Context

Text is written directly in about 40 components, in `src/lib/notifications/copy.ts`, in the email templates under `src/lib/email` and `src/lib/sharing`, and in about 30 error messages thrown by server actions. The page is `lang="en"` with no direction. Dates are formatted with fixed `en-GB` and `en-US`. There are about 70 left and right utility classes plus rules in `globals.css`. The handwriting font, Kalam, has no Arabic. Profiles hold only the display name. There is no locale in the address, and the app is behind sign-in. See proposal.md for why.

## Goals / Non-Goals

**Goals:**
- Add Spanish and Arabic without changing what the app does.
- One place for the text of each language, with English as the fallback.
- Arabic text that reads properly: the parts people read as text turn right to left, while the layout of the app stays the same in every language.
- Emails in the recipient's language.

**Non-Goals:**
- Translating what people write.
- A language in the address, or any language beyond these three.
- Machine translation at run time.

## Decisions

- **Language is a profile setting plus a cookie.** A `locale` in a private `user_settings` table (own row only, null until chosen; kept off `profiles`, which other people can read). A cookie copies it so the first render of a page already knows the language. With no choice, the browser's `Accept-Language` decides, and English if it is unsupported. A URL prefix is not needed for a signed-in app. Only the public invite page could use one later.
- **Library.** The first task is to read this project's Next documentation (`node_modules/next/dist/docs`) and check a library that supports App Router server components, ICU plural messages and no URL prefix, `next-intl` being the likely one. If none fits, a small own layer on `Intl.PluralRules` and message files is the fallback. The choice is made there, not assumed here.
- **Messages in files per language.** `messages/en.json`, `es.json`, `ar.json`, keyed by area, with ICU plural syntax for counts. A test fails when a key exists in English and not in another language, or the other way round, so nothing is forgotten. At run time a missing key falls back to English.
- **Server text.** Errors thrown by actions carry a message key, and the client shows it translated. Notifications keep their kind and data in the database and are described at display time in the viewer's language, so old notifications switch language too. Emails are rendered with the recipient's locale, read from the profile.
- **Dates and numbers** go through `Intl` with the active locale. Arabic uses the `latn` numbering system, so digits stay 1, 2, 3.
- **Right to left.** `<html lang dir>` is set from the locale. Left and right classes become logical ones (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`), and the same in `globals.css`. Menus that place themselves by the right edge use the inline end edge. Direction icons (arrows, chevrons, the sort's backward clock where it implies direction) flip with `rtl:`. Drag layout needs no special case because the grid already follows the direction.
- **User text direction.** Titles, descriptions, comments and names get `dir="auto"` so each reads in its own direction.
- **Font.** Arabic gets its own font loaded for the Arabic subset only, chosen from hand-written Arabic faces (a preview is part of the first Arabic task), and Kalam stays for Latin.
- **Steps.** 1: the system and English moved out, no visible change. 2: Spanish. 3: right to left and Arabic. 4: emails and notifications in the recipient's language. Each step ships on its own.

## Risks / Trade-offs

- Moving all text out touches most files, so it is a large diff, kept safe by doing English with no visible change first and running the browser suites.
- Arabic copy needs a native reader. Drafts are written here and flagged for review before release.
- Mirroring surfaces layout bugs in rarely seen places (frames, stickers, the pin and the drag overlay). Right to left screenshots of each screen are part of the checks.
- Longer Spanish and Arabic words can break small notes and the header on phones, so the layouts are checked at phone width.
- The emoji ink icons are drawn pictures and need no translation, but their labels do.

## Open Questions

- Which Arabic hand-written font to use: decided from the preview in step 3.
- Whether the public invite page should get its own language switch: assumed no for now, it follows the browser.
- Invitation emails are sent by the inviter's session, which cannot read the invitee's setting, so they go out in English for now. Notification emails, sent with the service role, use the recipient's language.
- The layout is not mirrored for Arabic (decided while building): the page stays left to right and only text parts, such as the activity, the description, notifications and notices, are turned with `dir`.
