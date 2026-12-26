# Design

## Context

See proposal.md for the motivation and specs/ for the behavior. Here is what exists today:

- A card is a row of `public.todos`. Its kind is `todo` or `note`, and two checks tie kind to status and due date: `todos_kind_status_check` and `todos_kind_due_check`. Clients change a card's kind only through `set_card_kind()`.
- `due_date` is a `date`. It is formatted in UTC so that it never shifts, and "overdue" is decided in the browser against the viewer's local day (`isOverdue` in `src/lib/todos/order.ts`).
- Sorting, including by due date, is done in TypeScript (`src/lib/todos/order.ts`), so it has the viewer's today.
- Nesting uses `parent_id`. The limit of 10 levels is enforced through `private.lineage()`.
- The kinds table lives in `src/lib/todos/kinds.ts`, and the database spells out the same rules.
- No date or time-zone library is installed. Database behavior is tested with pgTAP in `supabase/tests`, and logic with vitest.

## Goals / Non-Goals

**Goals:**
- One way to answer "on which days does this card fall?", shared by the board now and the calendar later.
- No rows written for occurrences nobody touched.
- The database refuses any rule, time, zone or occurrence the specs disallow, as it does for kinds today.

**Non-Goals:**
- A full iCal RRULE, or exceptions such as moving one occurrence.
- Server-side scheduling (reminders). Nothing in this change runs on a timer.

## Decisions

### 1. Repeating is columns on the card, not a kind
`todos` gains:
- `due_time time`, null when there is no time;
- `time_zone text`, an IANA name, null when there is no time;
- `repeat jsonb`, null when the card does not repeat.

Checks: a time requires a date, a zone exists exactly when a time does, and a rule requires a date. `todos_kind_due_check` is dropped, so a note may have a date.

In `kinds.ts`, the `due` ability splits into `date: true` for both kinds and `deadline` (overdue, called due) for todos only.

*Alternative:* an `agenda` kind. Rejected because a repeating todo would then need yet another kind.

### 2. Rule shape
The rule is one of:
```
{ "freq": "day" | "month" | "year", "every": 1..99, "until"?: "YYYY-MM-DD", "count"?: 1..999 }
{ "freq": "week", "every": 1..99, "weekdays": [1..7, ...], "until"?: ..., "count"?: ... }
```
Weekdays use ISO numbering, 1 = Monday. `until` and `count` are mutually exclusive. The start of the series is always the card's `due_date`, so it is not stored twice. An immutable SQL function `private.valid_repeat(jsonb, date)` backs a check constraint. The same shape is a TypeScript type with a parser in a new `src/lib/todos/repeat.ts`.

*Alternative:* store an RRULE string. Rejected because it is harder to validate in SQL and offers far more than the app uses.

### 3. Time is a local time plus a zone, never UTC
`due_date + due_time` is a local time in `time_zone`. Occurrences are worked out on local dates, so 10:00 stays 10:00 across daylight-saving changes. An instant is computed only to display the time to a viewer or to compare it with "now".

A zone is validated by a trigger against `pg_timezone_names`, because a check constraint cannot query a table. The default zone is the setter's `Intl.DateTimeFormat().resolvedOptions().timeZone`, sent with the form.

Converting a zone's local time to an instant uses a small helper on `Intl.DateTimeFormat` with `timeZone`: guess, compare offsets, and adjust once. A time that doesn't exist or happens twice on a daylight-saving change resolves to the later offset. Before writing that helper, check browser support for `Temporal`. If every supported browser has it, use it and skip the helper.

*Alternative:* `timestamptz`. Rejected because a stored instant drifts by an hour for a repeating local time, as the proposal explains.

### 4. Occurrence state lives in one table, and content in a child card
```
public.card_occurrences
  series_id  uuid  references todos on delete cascade
  on_date    date
  state      text  check (state in ('done', 'skipped'))
  by_id      uuid, at timestamptz
  primary key (series_id, on_date)
```
A row exists only while an occurrence is done or skipped. Undoing the state deletes the row.

Content goes in a child card: `todos.occurrence_date date`, with `parent_id` set to the series and `unique (parent_id, occurrence_date)`. Such a card is created by the first write to that occurrence. It inherits access, comments, attachments, activity, search and the depth limit through the normal `parent_id` path. An occurrence card has **no status of its own**: the status check becomes `(kind = 'todo' and occurrence_date is null) = (status is not null)`. Its tick is read from `card_occurrences`, so done-ness has a single source.

*Alternative:* store every kept occurrence, done-only ones included, as a child card. Rejected because a daily todo would leave hundreds of empty cards in search, exports and lists.

*Alternative:* store state on the occurrence card. Rejected because ticking would then create a card.

### 5. Writes go through two functions
- `set_occurrence(series_id, on_date, state | null)` is `security definer`. It checks that the caller can edit the series, that the series repeats, and that `private.falls_on(repeat, due_date, on_date)` holds. Then it upserts or deletes the state, writes activity, and creates notifications for `done`.
- `occurrence_card(series_id, on_date)` returns the occurrence card, creating it if missing, under the same checks plus the depth limit. The client calls it on the first write to that occurrence, then edits the card through the existing paths.

`falls_on` is pure arithmetic per frequency: day difference mod N; week difference mod N together with the weekday, or the start itself; month difference mod N with the day clamped to the month's length; and the year likewise. It also respects `until`. For `count`, it computes the occurrence's index from the start. For days, months and years that's arithmetic. For weeks it is weeks × weekdays plus the position within the week.

### 6. One TypeScript module computes occurrences, and the board and the calendar both use it
`src/lib/todos/repeat.ts` exports:
- `occurrences(card, from, to)`, which yields local dates;
- `current(card, states, today)`;
- `describe(rule, t)`, which gives the rule in words through `messages/`.

It is pure, with no I/O. `order.ts` sorts by `current()`'s date and time. `isOverdue` takes the current occurrence and, for a timed card, "now".

**The SQL and TypeScript versions of `falls_on` must agree.** One JSON fixture of `(rule, start, date, expected)` cases is run by both vitest and a pgTAP test, so if one version changes, the other's tests fail.

### 7. A rule edit doesn't touch stored rows
Changing `repeat` or `due_date` leaves `card_occurrences` and occurrence cards as they are. The UI lists kept occurrences together with the computed ones, ordered by date. A stored date the new rule no longer falls on appears among them, marked as kept. `set_occurrence` checks `falls_on` only when *creating* a state, so undoing an old state stays possible after a rule change.

### 8. Kind change
`set_card_kind()` carries `due_date`, `due_time`, `time_zone` and `repeat` both ways. It also changes the kind of every occurrence card. When going to a note, it deletes the `card_occurrences` rows with state `done` and keeps the `skipped` ones, since skipping still makes sense for a note.

### 9. Export and import
The export shape version goes up by one. Each card gains `time`, `timeZone`, `repeat` and `occurrences: [{date, state}]`, and occurrence cards carry `occurrenceDate`. Import accepts both the previous version and the new one. It validates the rule with the TS parser before writing anything, as the atomic-import change requires, then writes states through the same insert path.

## Risks / Trade-offs

- **[Two implementations of `falls_on`]** → The shared fixture runs in both test suites, and the SQL version only answers yes or no, so it stays small.
- **[A rule edit leaves stored dates the rule no longer falls on]** → This is intended (spec: Changing or removing a rule). They're shown as kept. Nothing is deleted without a person asking.
- **[A viewer's "today" differs between people]** → Already the case for overdue today. The current occurrence follows the viewer, which matches the spec.
- **[A weekly `count` index is the hardest arithmetic]** → Cover it with fixture cases at week boundaries and for a start that isn't one of the weekdays.
- **[A time that doesn't exist or happens twice in a zone]** → Resolve it in one fixed way (the later offset) and test it.
- **[Realtime]** → `card_occurrences` must be in the realtime publication, so that a tick on one device shows on others the way status does.

## Migration Plan

Following the releases spec, the database goes first and the code after:
1. One migration adds the columns, the checks, `card_occurrences` with RLS (readable and writable by whoever can read or edit the series), the functions, and the extended activity and notification kind checks. Every existing row stays valid: no row has a time or a rule, and notes have no date.
2. Then deploy the code. Old clients never send the new fields, so they keep working.

Rollback: drop the new functions, table and columns, and restore `todos_kind_due_check`. That restore fails if any note has a date, in which case clear those dates first. Accept this as a one-way change once people use dated notes.

## Open Questions

- Does every supported browser have `Temporal`? This only decides whether to write the ~20-line conversion helper (Decision 3).
- Which icon to use for repeat, and what the occurrence stepper looks like. These follow the existing glyph conventions and can be settled during implementation.
