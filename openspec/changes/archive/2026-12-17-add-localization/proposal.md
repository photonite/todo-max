# Proposal

## Why

The app is English only, and every piece of text, from the buttons to the emails, is written into the code. People who read Spanish or Arabic cannot use it comfortably, and Arabic also needs the whole layout mirrored.

## What Changes

- Spanish and Arabic join English as languages of the app. English stays the default and the fallback.
- A person chooses their language in the account menu. The choice is saved on their profile, so it follows them to every device and decides the language of the emails sent to them. Before they choose, it follows their browser.
- All text the app writes is translated: buttons, labels, tooltips, messages, errors, the activity feed, notifications and emails. What people write themselves (titles, descriptions, comments, names) is never translated.
- Plurals, dates and numbers follow the language. Arabic uses Western digits (1, 2, 3).
- Arabic text reads right to left where it is read as text (the activity, the description, notifications and notices), while the layout of the app stays the same in every language.
- Arabic text uses a font that covers Arabic, in a hand-written style where one exists.
- Work goes in steps that can each be shipped: the language system with English moved out, then Spanish, then right-to-left with Arabic, then emails and notifications.

## Capabilities

### New Capabilities
- `localization`: the languages of the app, how a person picks one, what gets translated, how plurals, dates and numbers follow it, and how right-to-left languages are shown.

### Modified Capabilities
<!-- None. The existing requirements describe behavior, not wording, so they still hold in every language. -->

## Impact

- Nearly every component under `src/app` (text moves into message files), `src/lib/notifications/copy.ts`, `src/lib/email/` and the invite email.
- Left and right spacing and positions in components and `globals.css` become start and end, and the sort, pin and other menus that place themselves by the right edge are reworked.
- A `locale` column on profiles, with a migration and tests.
- A localization library, and an Arabic font.
- Not in scope: translating user content, a language in the page address, more than these three languages, and machine translation at run time.
