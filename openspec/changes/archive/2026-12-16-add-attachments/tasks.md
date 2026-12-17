# Tasks

## 1. Data

- [x] 1.1 Migration: `todo_attachments` with RLS, `add_attachment` and `remove_attachment`; verify with pgTAP for a member, someone invited to a subtask, an outsider, unsafe schemes, the 20 limit, removal by adder, manager and someone else, and cascade on todo deletion
- [x] 1.2 Activity kinds for attached and removed, with the name scrubbed on removal; verify with pgTAP, and add the sentences with unit tests including "You" forms

- [x] 1.3 In-app notification on attach, with its copy; verify with pgTAP for recipients, never the actor, no email and nothing on removal, and with a unit test for the text

## 2. Attaching by link

- [x] 2.1 Server actions for adding and removing, with name default and address validation; verify with unit tests
- [x] 2.2 📎 in the comment box opening the attach box with link, name and the access and visibility note, and the list on the todo screen with kind icons, open and remove-with-confirm; verify in a browser run as owner and member, live between them, at 375px
- [x] 2.3 📎 count on board notes; verify in the browser with none and two

## 3. Attaching from Drive

- [x] 3.1 Picker client loaded on demand with `drive.file`, token in memory only, shown only when configured; verify with unit tests and a browser run with stubbed Google scripts for pick, cancel, declined consent and unconfigured
- [x] 3.2 `.env.example` and README setup steps (enable Picker API, restricted key, project number, scope); verify by following them for one real pick on localhost (needs the user's Google Cloud project)

## 4. Integration

- [x] 4.1 Privacy page: what an attachment stores and how Drive is used; verify `/privacy` says both
- [x] 4.2 Back up the local database and apply the migration; verify existing data is unchanged
- [x] 4.3 Run lint, type check, unit tests, database tests, the build and all browser suites once at the end; verify all pass
