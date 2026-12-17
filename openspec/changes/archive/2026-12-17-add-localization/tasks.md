# Tasks

## 1. The language system, with English moved out

- [x] 1.1 Read the Next documentation of this project, check the candidate libraries, and choose; note the choice in design.md
- [x] 1.2 Add a `locale` setting per person in `user_settings` (null, limited to the supported languages), with a migration and pgTAP tests, and a way to read and save it with an action
- [x] 1.3 Detect the language: profile, then cookie, then browser, then English; set `lang` on the page
- [x] 1.4 Move the English text of every component, action error, notification and email into `messages/en.json`, with plurals in message syntax, so nothing changes on screen
- [x] 1.5 Add the language choice to the account menu
- [x] 1.6 Add a test that every language has exactly the keys of English, and fall back to English at run time
- [ ] 1.7 Run `check.sh full` and confirm the English app is unchanged

## 2. Spanish

- [x] 2.1 Write `messages/es.json` with the plural forms Spanish needs
- [x] 2.2 Format dates, times and numbers with the active language
- [ ] 2.3 Browser checks for choosing Spanish, keeping it after a reload and on another device, and the browser default

## 3. Right to left and Arabic

- [x] 3.1 Replace left and right classes and CSS with start and end ones, and rework the menus placed by the right edge
- [x] 3.2 Set `dir` from the language, flip direction icons, and give user text `dir="auto"`
- [x] 3.3 Preview hand-written Arabic fonts, choose one, and load it for Arabic only
- [x] 3.4 Write `messages/ar.json` with the six plural forms and Western digits
- [ ] 3.5 Check every screen mirrored, including frames, stickers, the pin, the drag overlay and the phone layout, with screenshots
- [ ] 3.6 Browser checks for the Arabic layout, an Arabic note in an English app and the reverse, and dragging

## 4. Emails and notifications

- [x] 4.1 Render the activity and comment notifications in the language of the viewer, from the stored kind and data
- [x] 4.2 Render emails in the recipient's language, with English for a guest with no profile
- [ ] 4.3 Tests for a comment email to a Spanish user and an Arabic user, and for the invite email to a guest

## 5. Release

- [ ] 5.1 Have a native reader review the Spanish and the Arabic text
- [ ] 5.2 Run `check.sh full`, `openspec validate add-localization --strict`, and push the migration before the code
