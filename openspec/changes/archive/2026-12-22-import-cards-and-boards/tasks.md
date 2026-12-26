# Tasks

## 1. Read and validate the file

- [x] 1.1 Write the parser in `src/lib/import/parse.ts`: turns the uploaded text into a clean card tree using only the fields import restores, checks `version` ≤ 1, depth ≤ 10, count ≤ 2000, body size cap, and every value with the existing validators (title, kind, color, paper, frame, size, due date, attachment name and http(s) URL); rejects a done todo with undone sub-todos. Verify with unit tests: valid card file, valid board file, not JSON, not an export, newer version, too deep, too many, bad link, bad color, inconsistent done state, and that comments/activity/people in the input never appear in the output.
- [x] 1.2 Add the preview summary (cards, sub-cards, boards, and which kinds of content were left out) to the parser's result. Verify with unit tests on files with and without comments, activity and people.

## 2. Write the cards

- [x] 2.1 Write the creator in `src/lib/import/write.ts`: create each root (Unsorted, or onto the new board), sub-cards with `add_subtask`, then description, due date, size and attachments, then done status from the leaves up. Verify with unit tests on a fake client: order of calls, children done before parents, sub-cards get no color/paper of their own.
- [x] 2.2 Add the board step: unique name by suffix ("Name (2)"), the board limit checked before any write, color, sort and surface from the file. Verify with unit tests: name taken (any case, and the default board's name), at the limit, 40-character names.
- [x] 2.3 Add rollback: on any failure delete every root created and the new board, and report failure (and an "may be incomplete" report if the rollback itself fails). Verify with a unit test that fails the Nth write and checks that everything created was deleted.

## 3. The route

- [x] 3.1 Add `POST /api/import` with `?preview=1`: signed-in only (401), cross-site refused (403), body size cap (413), parse errors as 400 with a message key, preview writes nothing, confirm writes and returns where to go. Verify with route tests against a fake client, including that a preview and a rejected file perform no writes.

## 4. The control

- [x] 4.1 Add the import control with icon and label, file choice, preview with counts and the left-out list, confirm and cancel, and working and error states, in the board panel and where boards are created; go to Unsorted after a card import and to the new board after a board import. Add en, es (Argentine, "papelito") and ar strings. Verify with component tests for each state and with the messages test that all three locales have every key.
- [x] 4.2 Add an end-to-end spec in `e2e/import.spec.ts`: export a card with sub-cards and import it back (new card in Unsorted, structure and done status kept, no comments or people), import a board file twice (second is "Name (2)"), a bad file creates nothing, signed out is refused. Verify it passes against local Supabase, using Sam and Lena as sample people.

## 5. Finish

- [x] 5.1 Run the full unit suite, type check, lint and `openspec validate import-cards-and-boards --strict`, and verify all pass.
