## 1. New notes

- [x] 1.1 Close the new note form on submit and keep the draft with the operation
- [x] 1.2 A store of notes being saved, mounted in the app frame
- [x] 1.3 Placeholder tile in the board grid with a saving look; removed after success once the board has refreshed, at once on failure or account change

## 2. Edits

- [x] 2.1 Close the editor on submit; the note shows the edited text until the refresh arrives
- [x] 2.2 On failure restore the note and leave the failure to the save activity note and Recover draft

## 3. Tests

- [x] 3.1 Unit tests for the store and the form closing on submit; update the form tests that expect it to stay open
- [x] 3.2 E2E with a slow save: submit a note, use the board meanwhile, see the placeholder settle; a failing save and Recover draft; probe on desktop and phone; update docs/features.md
