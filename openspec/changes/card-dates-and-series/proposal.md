# Proposal

## Why

Some things come back: a weekly 1:1 that needs an agenda each time, or plants that need watering every three days. Today a card has one date at most, and only a todo can have one, so people retype recurring cards or keep one card and lose track of each time. A later calendar view (day, week, month) needs every card to answer "on which days does it fall?", and this change gives cards that answer.

## What Changes

- **Repeating is a property of a card, not a new kind.** A todo or a note can repeat. "Agenda note" is a note that repeats. The kinds table stays at two kinds.
- **Notes can have a date.** A note can be given a calendar day, like a todo's due date. For a note it is a date, not a deadline, so a note is never overdue.
- **An optional time of day, in a time zone.** Any dated card can also have a time. A time is kept as the local time in a named time zone (for example 10:00, Europe/Madrid), not as UTC, so a repeating 10:00 stays at 10:00 when the clocks change. The zone defaults to the creator's device zone and can be changed on the card. Each viewer sees the time in their own zone, with the card's own time shown too when the zones differ. A card with only a date has no zone and shows the same day to everyone, as today.
- **Repeat rules.** A dated card can repeat every N days, every N weeks on chosen weekdays, every N months on its day of the month, or every N years. It can repeat forever, until a date, or a set number of times. The card's date is the first occurrence. A monthly rule on the 29th, 30th or 31st falls on the last day of shorter months.
- **One card per series, with occurrences computed from the rule.** Nothing is created ahead of time. An occurrence is stored only when it gets data of its own: it is marked done or skipped, or someone writes in it.
- **An occurrence holds content when needed.** Writing a description, a sub-card, a comment or an attachment on one occurrence creates a card for it, kept inside the series. It is shared, commented and edited like any card, and it counts toward the depth limit.
- **Standing items versus that day's items.** Sub-cards on the series show on every occurrence, for example the standing agenda. Sub-cards on an occurrence belong to that day only. Occurrence cards are listed by date, separate from the series' own sub-cards, and are not counted in its progress.
- **Repeating todos are done one occurrence at a time.** Ticking a repeating todo marks its *current occurrence* done and moves it on to the next. The series itself stays open. The current occurrence is the latest one on or before today that is neither done nor skipped, or else the next one coming. Only the current occurrence can be overdue: an older missed occurrence is just missed and is not piled up as overdue. One occurrence can be skipped, and both done and skipped can be undone.
- **Editing the rule applies to the whole series.** Occurrences computed after the edit follow the new rule. Stored occurrences keep their dates and content, even where the new rule would not land, so no written agenda is lost. Ending a series is done by giving it an end. Changing only one occurrence, or this one and the ones after it, is not part of this change.
- **On the board,** a repeating card shows a repeat glyph with a tooltip and the date of its current occurrence, and sorting by date uses that date. Opening a repeating card shows the series with its current occurrence selected, and steps to the previous and next ones.
- **Activity and notifications.** Setting, changing or clearing the time or the rule is recorded in activity. Marking an occurrence done notifies people as a completion does, and undoing it follows the rules for undone completions. Skipping is recorded but does not notify.
- **Export and import** carry the time, the rule and the stored occurrences.

Out of scope, for later changes: the calendar view; carrying unticked items over from one occurrence to the next; moving one occurrence or splitting a series from a date; reminders, and with them a time zone stored for each person.

## Capabilities

### New Capabilities
- `card-series`: repeat rules on cards, computed occurrences, the current occurrence, done and skipped occurrences, occurrence cards with their content, standing items versus per-occurrence items, and editing or ending a rule.

### Modified Capabilities
- `card-kinds`: a note may have a date (never overdue). The kinds table separates "has a date" from "has a status".
- `todos`: an optional due date gains an optional time in a time zone. A timed todo is overdue once its moment has passed. For a repeating todo, the overdue mark and the shown date refer to its current occurrence.
- `board-ordering`: sorting by date uses a repeating card's current occurrence, and dated notes sort among dated todos.
- `activity`: entries for a time and a rule being set, changed or cleared, and for occurrences marked done, skipped or undone.
- `notifications`: marking an occurrence done notifies as a completion does. Skipping does not.
- `export`: the time, the rule and the stored occurrences are always included.
- `import`: the time, the rule and the stored occurrences are restored.

## Impact

- **Database:** time, time zone and rule columns on `todos`. The `todos_kind_due_check` constraint is relaxed so notes can have a date. A new occurrences table holds the series, the date, the state (done or skipped) and an optional occurrence card, with access following the series card. Activity and notification kind checks are extended.
- **Shared logic:** [kinds.ts](../../../src/lib/todos/kinds.ts) gains a date ability per kind. A new pure module computes the occurrences in a date range and the current occurrence. It will be shared by the board and, later, the calendar, and needs no new dependency.
- **UI:** the date field gains time and repeat controls (glyphs with tooltips), the card shows a repeat marker, and the card screen gains an occurrence stepper. New strings in `messages/` for every language.
- **Export and import:** a new export shape version, read by import with older versions still accepted.
