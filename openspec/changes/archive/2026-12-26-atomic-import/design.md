# Design

## Context

- `writePlan` (`src/lib/import/write.ts`) makes an import through a `Writer`, with one database call per step: board, sort, card, unsort, description, each attachment, each card inside, status. On an error it deletes what it made, newest first.
- Each `supabase.rpc` call is a transaction of its own. That is why a stopped request leaves what was already committed.
- The card functions the import uses already exist, and each one keeps its own rules:

  | Function | Security | What it checks |
  |---|---|---|
  | `create_personal_card`, `place_todo` | invoker | row-level security, as the person |
  | `create_board_card`, `add_subtask`, `add_attachment`, `set_todo_status` | definer | `auth.uid()` and the board's or card's access, inside the function |

- A board is made in TypeScript (`addBoardMutation`): the app picks its position (highest + 1024) and its colour (`nextColor`). Then `saveSort` sets its sort. The database makes sure of the rest:
  - the `boards_limit` trigger allows 11 boards of a person's own,
  - the unique index on `(user_id, lower(btrim(name)))` refuses a second board with the same name,
  - the row-level security policies on `boards` refuse writes to someone else's board.
- Supabase runs each request of a signed-in person with a statement timeout, 8 seconds by default.

## Goals / Non-Goals

**Goals:**
- One import, one transaction. Any error, or a request stopped part-way, leaves nothing.
- Every rule that applies to a person making cards by hand still applies, because the same functions do the writing.
- A 500-card import takes a few seconds, not minutes.

**Non-Goals:**
- Changing what the file may hold, what the preview shows, or the 500-card limit.
- Making a retry after a lost answer safe on its own, for example with a key for each import. See Risks.
- Moving the checks of the file into SQL. They stay in `parse.ts`.

## Decisions

**One function, `import_plan(p_plan jsonb)`, `security invoker`.**
- The server calls it once through `supabase.rpc`. PostgREST runs the call as one transaction, so anything raised inside rolls all of it back.
- Inside, it makes each board, then each card through the existing functions, in the order `writePlan` uses today:
  - board, then sort;
  - card, placed, or made on Focus and taken off it for Unsorted;
  - description and due date;
  - attachments;
  - the cards inside, recursively;
  - status, last of all.
- It returns the id of the board made, for the board file's redirect.
- Rejected, `security definer`: it would run as the database owner and skip row-level security. Then everything the function inserts directly, such as boards, would have to be checked by hand.
- Rejected, plain inserts into `todos`, `todo_boards` and the rest: that copies the rules of six functions into a seventh, and they would drift apart.

**TypeScript keeps everything that reads first.**
- The server reads the person's boards once, as today, and works out each new board's name (`uniqueName`), colour and position. These go into the plan.
- The function inserts the board row as the person, so the policies, the limit trigger and the unique name index all apply.
- A board made by the person in another tab between the read and the write can make a name or the limit clash. The whole import then fails and nothing is kept: the same answer as the limit gives today, and safe.

**The plan is the parsed plan, as JSON.**
- `ImportPlan` from `parse.ts` already holds only checked values. The server adds the board names, colours and positions, plus where a card file's cards go: Unsorted, Focus, or a board and whether it is shared.
- The function reads only the keys it knows. A value the database refuses raises an error, which rolls back the whole import.

**The rollback code goes.**
- `Writer` and `supabase-writer.ts` give way to one `importPlan(supabase, payload)` call.
- `writePlan` becomes `importPayload(plan, boards, into)`: a pure function, unit-tested as it is now.
- `deleteCard`, `deleteBoard` and the `uncertain` flag go.

**Errors the person can act on keep their own answer.**
- The board limit is raised by its trigger as `23514`, "too many boards"; the server turns that into `tooManyBoards`. Another `23514` is a check the plan broke.
- A name clash, `23505`, can only come from a board made in another tab since the names were read. It is `failed`, not `tooManyBoards`: nothing was kept, and a retry picks a new name.
- Every other error is `failed`, and now it is true that nothing was kept. No answer from the database, or a 5xx on the way, is `unknown`.

## Risks / Trade-offs

- **The answer can be lost after the transaction committed**, for example on a 504 or a dropped connection. The import is then whole, but the app cannot say so.
  - The client keeps an answer for the unknown outcome, "may have been made, check your cards before trying again", in place of "may be incomplete".
  - The window shrinks from minutes to the few seconds the function takes.
  - A key for each import, refusing a second run of the same one, would close it fully. It is left out until it is needed.
- **The statement timeout.** One call must finish within Supabase's limit for a signed-in person, 8 seconds by default.
  - Expected well inside it: each insert is a fraction of a millisecond inside the database, where today each is a round trip of 20–80 ms.
  - Measured on the local database: 500 cards (100 with 4 inside each, an attachment each) in 713 ms, as a signed-in person. The hosted one is to be measured before release.
  - If it comes close, lower the card limit. Raising the timeout for the role would affect every request.
- **The function is one more place where the shape of a card lives.** Its pgTAP tests cover each kind of card and each place, so a later change to a card function that breaks import fails there.
- **Activity and notifications.** The triggers that record activity fire as they do now, inside the same transaction, and go with it on a rollback.
