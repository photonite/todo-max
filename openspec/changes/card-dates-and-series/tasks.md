# Tasks

## 1. Rules and occurrences, as pure logic

- [ ] 1.1 Add `src/lib/todos/repeat.ts` with the rule type and a parser that refuses every shape the card-series spec disallows (every 0 or 100, count 0 or 1000, until before the start, until together with count, weekdays outside 1–7). Verify with vitest cases for each refusal.
- [ ] 1.2 Add `occurrences(card, from, to)` and `fallsOn(rule, start, date)`, covering the 31st and leap-day clamping, a start off the chosen weekdays, and `until` and `count`. Keep the cases in a shared JSON fixture `src/lib/todos/repeat.fixture.json`. Verify that vitest runs every fixture case.
- [ ] 1.3 Add `current(card, states, today)` covering today, between dates, missed, skipped and ended. Verify against the scenarios in "The current occurrence".
- [ ] 1.4 Add `describe(rule, t)` with strings in every language under `messages/` (notes are "papelito" in Spanish). Verify with vitest for en and es.
- [ ] 1.5 Check `Temporal` support in the browsers the app supports. Then add either a `Temporal`-based local-time-to-instant helper or the `Intl` fallback, resolving times that don't exist or happen twice on a daylight-saving change to the later offset. Verify with vitest across a Madrid daylight-saving change and the 23:30 Madrid to Tokyo case.

## 2. Database

- [ ] 2.1 Write a migration that adds `due_time`, `time_zone` and `repeat` to `todos` with their checks, drops `todos_kind_due_check`, and adds a zone trigger checking `pg_timezone_names` plus `private.valid_repeat`. Verify with pgTAP that a time without a date, a zone without a time, an unknown zone, a bad rule and a rule without a date are each refused, and that a dated note is accepted.
- [ ] 2.2 Add `private.falls_on` in SQL. Verify with a pgTAP test that reads the same `repeat.fixture.json` cases and agrees with all of them.
- [ ] 2.3 Add `card_occurrences` with RLS that follows the series card, add it to the realtime publication, and add `todos.occurrence_date` with `unique (parent_id, occurrence_date)` and the new status check. Verify with pgTAP that a person who can't read the series sees no rows and that two occurrences of one series can't share a date.
- [ ] 2.4 Add `set_occurrence` and `occurrence_card` (access, `falls_on` checked only when creating a state, the depth limit, activity entries). Verify with pgTAP: a Wednesday on a Monday series is refused, undo works after a rule change, writing in an occurrence at level 10 is refused, and activity rows are written.
- [ ] 2.5 Extend the activity and notification kind checks. Notify on `done` the way a completion does and on undo the way an undone completion does, never on skip or on a rule change. Verify with pgTAP using the "Occurrence notifications" scenarios.
- [ ] 2.6 Record time, zone and rule changes in activity, keeping both values. Extend `set_card_kind` to carry dates, times and rules both ways, change the occurrence cards' kind, and drop `done` states when the card becomes a note. Verify with pgTAP for both directions.
- [ ] 2.7 Run `npm run test:db` and verify the whole suite passes.

## 3. Kinds, sorting and overdue

- [ ] 3.1 Split the `due` ability in `kinds.ts` into `date` and `deadline` and update every caller. Verify with `kinds.test.ts` and a grep that finds no remaining `hasDue` callers.
- [ ] 3.2 Sort by due date using the current occurrence, times before untimed cards on the same day, and ended series and undated cards last, in `order.ts`. Verify with vitest using the board-ordering and card-kinds sorting scenarios.
- [ ] 3.3 Make `isOverdue` take the current occurrence and "now" for timed cards, and never mark a note. Verify with vitest using the "Overdue todos" scenarios.

## 4. Editing dates, times and rules

- [ ] 4.1 Extend the date picker (`date-field.tsx`) with a time, a zone defaulting to the device zone, and a repeat rule with its end, each as an icon with an aria-label and a tooltip, and offer it on notes. Clearing the date clears the time and the rule. Verify with an e2e test that sets a weekly 10:00 rule on a note and reloads.
- [ ] 4.2 Carry the new fields through the form-save routes and server actions with validation, using the parser from 1.1. Verify that `actions.test.ts` covers a refused rule and a saved rule.
- [ ] 4.3 Show the time in the viewer's zone, with the card's own time alongside when the zones differ, on the board and on the card screen. Verify with an e2e test run with a different `timezoneId`.

## 5. Series on the board and on the card screen

- [ ] 5.1 Show the repeat icon (tooltip: the rule in words) and the current occurrence's date on a repeating card, or "ended". Verify with e2e on a weekly series.
- [ ] 5.2 Make ticking a repeating todo call `set_occurrence` for the current occurrence, keep the card open and move it to the next date, with undo. Verify with e2e: tick, see the next date, undo.
- [ ] 5.3 Add an occurrence stepper to the card screen (previous and next icons, showing done, skipped, written-in and untouched states) with skip and unskip, the series' standing items on every occurrence, and kept occurrences listed by date outside the standing list and excluded from progress. Verify with e2e using the "Standing agenda" and "Progress" scenarios.
- [ ] 5.4 Create the occurrence card on the first write to an occurrence (description, sub-card, comment, attachment) through `occurrence_card`. Verify with e2e: write in 12 January, and another member sees it there, with nothing stored for the other dates.
- [ ] 5.5 Make sure a rule edit keeps kept occurrences visible at their dates. Verify with e2e using the "Monday becomes Tuesday" scenario.

## 6. Export and import

- [ ] 6.1 Bump the export shape version and add the time, zone, rule, occurrence states and `occurrenceDate` to JSON, and the rule in words and nested occurrences to Markdown. Verify with the export vitest suite using the series scenarios.
- [ ] 6.2 Make import accept both versions, validate rules before writing anything, and restore occurrences. Verify with the import tests: a series comes back, an older file comes back, and a bad rule creates nothing.

## 7. Integration

- [ ] 7.1 Run the full vitest, pgTAP and e2e suites once before the commit, and verify all pass.
- [ ] 7.2 Check a repeating card at 375 px wide and through keyboard and screen-reader names, and verify it meets the "Small screens" requirement and every new control has a name.

## Workflow follow-up

- Archive the change once it is merged.
