# Tasks

## 1. The database function

- [x] 1.1 Add a migration with `import_plan(p_plan jsonb) returns uuid`, `security invoker`. It makes each board (insert as the person, then its sort), then each card through `create_personal_card` or `create_board_card`, `place_todo` for Unsorted, `add_subtask`, `add_attachment` and `set_todo_status`, in the order `writePlan` uses. It returns the board made for a board file. Grant execute to `authenticated` only. Verify: `npx supabase migration up` applies it, and `npm run test:db` still passes.
- [x] 1.2 Add `supabase/tests/import_plan.test.sql`, scoped to its own rows like the others. Cover:
  - a card file into Unsorted, Focus, an own board and a shared board;
  - a board file and a file of everything, with names already taken;
  - cards inside cards, attachments, an in-progress subtask and a done todo;
  - a bad value on the third card: nothing of the import is kept;
  - the board limit and a name clash: nothing kept, codes `23514` and `23505`;
  - a board that is not the person's: refused, nothing kept.

  Verify: `npm run test:db` passes with `npm run test:db:noise` loaded.
- [x] 1.3 Time `import_plan` on 500 cards with subcards on the local database, as a signed-in person. Verify: it finishes well inside 8 seconds. Write down the time in design.md; if it is close, stop and ask before going on.

## 2. The server

- [x] 2.1 Replace `writePlan` and the `Writer` with `importPayload(plan, boards, into)`, which adds each new board's name (`uniqueName`), colour and position, and `importPlan(supabase, payload)`, one `rpc` call. Delete `supabase-writer.ts` and the rollback code. Verify: tsc and lint are clean.
- [x] 2.2 Rewrite `write.test.ts` for `importPayload`: names, colours, positions, the board limit counted before the call, and where a card file's cards go. Verify: the unit tests pass.
- [x] 2.3 In `serve.ts`, turn the limit's `23514` ("too many boards") into `tooManyBoards` (409), no answer from the database into `unknown` (500), and any other error, a name clash (`23505`) included, into `failed` (500), with no `incomplete`. Verify: `serve.test.ts` passes, with a case for each.

## 3. The client and the words

- [x] 3.1 In `client.ts`, `incomplete` becomes `unknown`: no answer, or a 5xx the server did not send, after confirming. Update `client.test.ts`. Verify: the unit tests pass.
- [x] 3.2 Replace `failedIncomplete` with `unknown` in en, es and ar, so the panel says it as it says every other problem: "The import may have been made. Check your cards before trying again." In es, with voseo ("Revisá tus papelitos…"). Show it in `import-panel.tsx`. Verify: the three files have the same keys, and the unit tests pass.

## 4. Check the whole

- [x] 4.1 In `e2e/import.spec.ts`, check what a person meets when an import fails. A failure inside the database cannot be brought about from the browser, because the server checks the names and the limit just before the one call; that a failure part-way keeps nothing is proven by the database test (1.2). Here: a card file onto someone else's board, which only the database refuses, keeps nothing; and a confirmation whose answer is lost says it may have been made. Verify: the import suite passes.
- [x] 4.2 Run the full set: quick checks, `npm run test:db` with noise loaded, and `npm run test:e2e:full`. Verify: all green. (Lint, 895 unit, 979 database; browser 87 passed, with the known-flaky inline-edit caret test failing once under load and passing 39 of 39 runs on its own.)

## Workflow follow-up

- Before release, time one 500-card import on the hosted Supabase (a test account), and keep the card limit only if it is well inside the timeout.
- Archive the change once it is merged.
