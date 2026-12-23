# Design

## Context

Export writes `{version, exportedAt, scope, board?, cards: ExportCard[]}` (`src/lib/export/shape.ts`). The write paths import will reuse already exist and already validate: `create_personal_card` / `create_board_card` (top-level cards, take color, paper, kind, frame, size, due date, description), `add_subtask(parent, title, kind)` (title and kind only; sub-cards take their top-level card's color and paper), the edit path for description, due date and size, `set_todo_status` (a todo cannot be done before its direct sub-todos), the attachment insert, and `addBoardMutation` (name rules, color, surface, tint, limit). Nesting is capped at 10 levels. Deleting a board keeps its cards; deleting a card deletes everything under it. There is no client-side transaction. See proposal.md for scope.

## Goals / Non-Goals

**Goals:**
- Reuse the existing mutations so import cannot create anything the app would refuse from a person.
- Validate the whole file before the first write.
- Leave nothing behind when a write fails.

**Non-Goals:**
- A new SQL import function or migration.
- Idempotent re-import (a second import is a second copy by design).
- Reading Markdown or any format but the app's own JSON.

## Decisions

**One route, two steps.** `POST /api/import` takes the file as the request body. With `?preview=1` it validates and returns counts and what is left out, writing nothing; without it, it validates again and writes. The confirm step re-sends the file, so the server holds no state between steps. Alternative: store the parsed file between preview and confirm. Rejected: needs storage and expiry for a file of at most a few MB.

**Validate by parsing into a clean tree, not by trusting the file.** A parser builds a fresh tree holding only the fields import uses, each checked with the same validators the forms use (`validateTodo`, color, paper, frame, size, kind, due-date, attachment URL and name lengths), with `version` ≤ 1, depth ≤ 10, count ≤ the export ceiling (2000), and a body size cap. Unknown fields (comments, activity, people, arrangement position) are never read, so "left out" is structural. The preview counts what the parser saw dropped. Alternative: validate while writing. Rejected: fails part-way.

**New ids, always.** The file's ids are not used; the server lets the database create ids. Importing never collides with or overwrites an existing card, and the file's ids carry no authority. Alternative: reuse `p_id` for idempotence. Rejected: ids in a file from another account could collide, and a second import then silently does nothing.

**Write top-down, finish bottom-up.** Per root: create it (Unsorted via `p_board_id` null, or the new board), then walk its tree depth-first with `add_subtask`, then apply description, due date, size and attachments, then set done status from the leaves up so a parent is never finished before its parts. Frame, size, color and paper at creation go on top-level cards only; sub-cards inherit.

**Rollback by deleting what was made.** The route records every root it created. On any failure it deletes those roots (their sub-cards go with them) and, for a board file, the new board, then reports failure. Alternative: one SQL function doing the whole import in a transaction. Rejected for now: re-implements validation in SQL; revisit if rollback proves unreliable. A failed rollback is logged and reported as "the import may be incomplete".

**Board name made unique by suffix.** Try "Name", then "Name (2)", "Name (3)" against the person's board names and their default board's name, case-insensitive, trimming to keep within 40 characters. The board count is checked before any write, using the same limit as `addBoardMutation`.

**Client.** A "Import" control with an icon, in the board panel and in the places boards are created; it reads the file in the browser, posts it with `preview=1`, shows the counts and the left-out list, and posts again on confirm. Card files land in Unsorted, so after a card import the app goes to Unsorted. Same-site check and session as export.

## Risks / Trade-offs

- [Rollback itself fails] → report it plainly; the leftover is only the person's own cards, which they can delete.
- [Many sequential writes for a large file] → the 2000-card ceiling bounds it; show a working state; if it proves slow, batch the root creates.
- [A hand-edited file is a hostile input] → only the parser's output is ever used; every string goes through existing validators and parameterised calls; size and depth are capped before writing.
- [Done status of a todo with undone sub-todos in the file] → the parser rejects it as inconsistent rather than guessing.
- [Importing a file that came from another person's export brings their text into the person's account] → it is the person's own choice of file; no email, notification or sharing is triggered.

## Open Questions

- Whether a board import should also offer to import into an existing board instead of a new one (out of scope here).
