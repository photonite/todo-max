## Context

A card is a row of `todos`. Its `status` is `not null` (open, accepted, in_progress, done) and every layer assumes it: the status triggers (`guard_todo`), the done/undo functions, assignment (accept and start follow the status), due emails (`claim_due_emails`), the filters, sort-by-due, `splitDone`, completion animation, progress counts and the board's "all done" state. `due_date` is read in about 28 places. Sub-tasks are rows with a `parent_id`, created by `add_subtask`, and `guard_todo` forbids moving a row to another parent. Comments, activity, attachments, sharing, boards and ordering are tables keyed by the card's id.

In code and in the specs "note" already means any sticky card on the board (`notes.ts`, "Compact notes", `notes` in the board list). The new kind is also called note, as the person asked for. In this change "card" is the generic word and "note" the kind; existing identifiers are not renamed.

## Goals / Non-Goals

**Goals:**
- Notes with everything a card has except status, due date and assignment.
- Free nesting of any kind in any kind.
- A new kind later costs one allowed value, one entry in the capabilities table and its strings.

**Non-Goals:**
- A second kind beyond note, renaming the `todos` table or its columns, assigning notes, recurring notes.

## Decisions

**One table, a `kind` column.** `kind text not null default 'todo' check (kind in ('todo','note'))`. A separate notes table would rebuild comments, activity, attachments, sharing, boards, ordering and sub-items a second time, and nesting a todo under a note would need a polymorphic parent. Adding a kind later extends the check. Existing rows take the default.

**`status` is null for a note.** `status` becomes nullable with `check ((kind = 'todo') = (status is not null))`, so a kind with a status always has one and a kind without never does. The alternative, a stored `'open'` hidden by the UI, would leak into the done filter, the counts and the status history, and means every reader has to remember to ignore it. A `null` makes missed readers fail loudly in types. `due_date` gets `check (kind = 'todo' or due_date is null)`.

**A capabilities table in code, mirrored by the database checks.** `src/lib/todos/kinds.ts` holds `KINDS = { todo: { status: true, due: true, assign: true }, note: { status: false, due: false, assign: false } }` with helpers (`hasStatus`, `canAssign`, `canDue`). The board, filters, sort, counts, new-card form, completion and emails ask the table. A kind that can hold cards, and which, is not in the table: any kind holds any kind, so there is no rule to look up. The database cannot read the TypeScript table, so its checks and functions spell the same rules for the two kinds; adding a kind means editing both, which the pgTAP tests for kinds guard.

**The kind is fixed except through one function.** `guard_todo` rejects a changed `kind`, as it does a changed parent, unless the change comes from `public.set_card_kind(p_id, p_kind)`, which uses the same session-setting pattern as the owner handover (`todo_max.kind_change`). It is allowed only for someone who manages the card; to `todo` it sets status `open`, to `note` it clears status, due date and assignees, and in both cases writes a `kind` row to the activity. Undo of a completion is unaffected (a note has no completion).

**Creating takes a kind.** `createTodo` reads a `kind` field and inserts it; `add_subtask` gets a `p_kind` argument (default `'todo'`, so the old call still works) and the same depth check, now counting every kind. A sub-item takes its color and paper from the top card as before.

**Assignment and emails follow the table and the data.** `assign_todo`, `unassign_todo` and invite-assign refuse a note. `claim_due_emails` needs no change because a note has no due date, but a test pins it. Comment and edit notifications are untouched; `notify_status_change` never fires for a note.

**Filters get a facet, not a special case.** `StatusGroup` gains `note`: `statusGroup(card)` returns it for a card without a status. With nothing selected every card shows except done ones; with a selection a card shows only if its group is in it. The counts per choice already come from the facts.

**Counts, sort, completion by table.** `buildCounts` counts a child only when it has a status; the count shows only when the total of todo children is above zero. Sort by due puts a null due date last already (`"9999-99-99"`). `splitDone` treats a card without a status as active, and the "all done" note appears when there are no active todos while notes exist.

**UI.** The pad's tear-off opens a small choice, todo or note, then the form for that kind (no due date field for a note). The sub-item row in a card gets the same choice. A note has no checkbox and shows nothing in the status slot; the sub-items list shows a note as a plain line. Changing kind is in the card's style or edit menu, with the warning in the todo-to-note direction. Strings go in English, Spanish and Arabic.

## Risks / Trade-offs

- Nullable `status` touches every reader. Mitigation: the type becomes `Status | null`, so the compiler lists them; the capabilities table replaces `=== "done"` style tests where the meaning is "has a status".
- The database cannot read the TypeScript table, so the two can drift. Mitigation: pgTAP tests that exercise each rule per kind, and a unit test that every kind in the table is accepted by the database check.
- "Note" is now both the card in general and one kind. Mitigation: specs and the UI say "card" for the general thing; no identifier is renamed here, and the cost is a little confusion in code reading.
- Converting a todo to a note loses its status, due date and assignees. Mitigation: the warning, the activity row, and no way to convert silently.
- Production: the migration adds a column with a default and relaxes `status`; it is quick, and must be applied with the other pending board migrations. Back up the local database before applying it locally.
