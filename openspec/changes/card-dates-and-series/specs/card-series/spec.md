# Spec Delta

## Purpose

Lets a todo or a note repeat on a schedule as one card, a series. Each date it falls on is worked out from its rule, and is kept only once it is done, skipped or written in, so recurring work and recurring agendas can be tracked without retyping cards.

## ADDED Requirements

### Requirement: A dated card can repeat
A person who can edit a card with a date SHALL be able to give it a repeat rule: every N days, every N weeks on one or more weekdays, every N months on the day of the month of its date, or every N years. N SHALL be a whole number from 1 to 99. A card without a date SHALL NOT repeat. Both todos and notes SHALL be able to repeat.

#### Scenario: Weekly note
- **WHEN** Lena gives the note "1:1 with Sam", dated Monday 5 January, the rule every week on Monday
- **THEN** it falls on 5, 12, 19 and 26 January and on every Monday after that

#### Scenario: Every three days
- **WHEN** Sam gives the todo "water plants", due 1 March, the rule every 3 days
- **THEN** it falls on 1, 4, 7 and 10 March and so on

#### Scenario: Several weekdays
- **WHEN** a card dated Monday repeats every 2 weeks on Monday and Thursday
- **THEN** it falls on that Monday and Thursday, then on the Monday and Thursday two weeks later

#### Scenario: No date
- **WHEN** a person looks for a way to make a card with no date repeat
- **THEN** there is none until the card has a date, and the database refuses a rule on an undated card

#### Scenario: Out of range
- **WHEN** a rule is submitted with every 0 or every 100
- **THEN** nothing is saved and a validation message is shown

### Requirement: The card's date is the first occurrence
The date of a repeating card SHALL be the first date it falls on, and the dates after it SHALL follow from the rule. No date before it SHALL be an occurrence. For a weekly rule, the card's own date SHALL count as an occurrence even when its weekday is not one of the chosen weekdays.

#### Scenario: Starting midweek
- **WHEN** a card dated Wednesday 7 January repeats every week on Monday
- **THEN** it falls on 7 January and then on 12 January and every Monday after

### Requirement: Months without the day
A monthly rule SHALL fall on the card's day of the month and, in a month that has no such day, on that month's last day. A yearly rule from 29 February SHALL fall on 28 February in years that are not leap years.

#### Scenario: The 31st
- **WHEN** a card dated 31 January repeats every month
- **THEN** it falls on 31 January, 28 or 29 February, 31 March and 30 April

#### Scenario: Leap day
- **WHEN** a card dated 29 February 2028 repeats every year
- **THEN** it falls on 28 February 2029

### Requirement: How a series ends
A repeat rule SHALL either go on forever, end on a date, or end after a number of occurrences from 1 to 999. No occurrence SHALL fall after the end. A series that ends on a date before its first occurrence SHALL be refused.

#### Scenario: Until a date
- **WHEN** a weekly series from 5 January is set to end on 20 January
- **THEN** it falls on 5, 12 and 19 January only

#### Scenario: A number of times
- **WHEN** a daily series is set to end after 3 occurrences
- **THEN** it falls on three days and no more

#### Scenario: Ending before it starts
- **WHEN** a series dated 5 January is given the end 1 January
- **THEN** nothing is saved and a validation message is shown

### Requirement: Occurrences are kept only when used
The dates a series falls on SHALL be worked out from its rule. Nothing SHALL be created for a date ahead of time. An occurrence SHALL be kept once it is marked done or skipped or once something is written in it. An occurrence with nothing kept SHALL cost nothing and leave no trace.

#### Scenario: A year of Mondays
- **WHEN** a weekly series has run for a year and nobody touched it
- **THEN** nothing is stored for any of its dates, and every Monday is still shown as one of its occurrences

#### Scenario: Written in
- **WHEN** Lena writes a line in the 12 January occurrence of "1:1 with Sam"
- **THEN** that occurrence is kept with what Lena wrote, and the other dates are still unstored

### Requirement: The current occurrence
Every series SHALL have one current occurrence: the latest occurrence on or before the viewer's today that is neither done nor skipped, or, when there is none, the next occurrence after today. A series whose occurrences are all past and done or skipped SHALL have no current occurrence and SHALL show that it has ended.

#### Scenario: Today
- **WHEN** a weekly Monday series is viewed on Monday 12 January
- **THEN** its current occurrence is 12 January

#### Scenario: Between dates
- **WHEN** the 12 January occurrence is done and the series is viewed on Wednesday 14 January
- **THEN** its current occurrence is 19 January

#### Scenario: Missed
- **WHEN** nobody marked 5 or 12 January and the series is viewed on 14 January
- **THEN** its current occurrence is 12 January, and 5 January is just missed

#### Scenario: Ended
- **WHEN** every occurrence of a series that ended after 3 occurrences is done
- **THEN** it has no current occurrence and is shown as ended

### Requirement: A repeating todo is done one occurrence at a time
Completing a repeating todo SHALL mark its current occurrence done, and the next one SHALL become current. The series itself SHALL stay open and SHALL NOT be shown or hidden as done while any occurrence is still to come. An occurrence that is done SHALL be undoable. Only the current occurrence SHALL be marked overdue, and only when it is before today, or for a card with a time, when its moment has passed.

#### Scenario: Ticked
- **WHEN** Sam ticks "water plants" on 4 March, its current occurrence
- **THEN** 4 March is done, the card shows 7 March and it stays open on the board

#### Scenario: Undone
- **WHEN** Sam undoes the completion of 4 March
- **THEN** 4 March is no longer done and is current again

#### Scenario: One overdue mark
- **WHEN** a daily todo went unticked for a week
- **THEN** the card is marked overdue once, for its current occurrence, and the missed days are not each marked overdue

### Requirement: Skipping an occurrence
A person who can edit a series SHALL be able to skip one occurrence, of a todo or of a note, and to undo that skip. A skipped occurrence SHALL NOT be current and SHALL NOT be overdue.

#### Scenario: Holiday
- **WHEN** Lena skips the 29 December occurrence of "1:1 with Sam"
- **THEN** the series moves on to 5 January as if 29 December were done, and 29 December shows as skipped

#### Scenario: Unskipped
- **WHEN** Lena undoes the skip
- **THEN** 29 December is an ordinary occurrence again

### Requirement: Writing in an occurrence
A person who can edit a series SHALL be able to write in one occurrence: give it a description and add sub-cards, comments and attachments to it. The first such write SHALL keep that occurrence as a card held by the series, of the series' kind, titled by its date. It SHALL be shared, discussed, edited and searched like any card, and SHALL count toward the nesting limit. A held occurrence of a repeating todo SHALL have its own status, which is the occurrence's done state.

#### Scenario: The agenda for one day
- **WHEN** Lena opens the 12 January occurrence of "1:1 with Sam" and adds the sub-task "send deck"
- **THEN** "send deck" belongs to 12 January only, and Sam, who is on the series, sees it there

#### Scenario: A comment on one day
- **WHEN** Sam comments on the 12 January occurrence
- **THEN** the comment is on that occurrence, and Lena is notified as for a comment on any card

#### Scenario: Too deep
- **WHEN** a series is already at the tenth level and someone writes in one of its occurrences
- **THEN** it is not kept and they are told how deep cards can go

### Requirement: Standing items and items for one day
Sub-cards of the series itself SHALL be standing items, shown on every occurrence. Sub-cards of an occurrence SHALL show only on that occurrence. Kept occurrences SHALL be listed by date, apart from the series' own sub-cards, and SHALL NOT count in the series' done-out-of-total count.

#### Scenario: Standing agenda
- **WHEN** "1:1 with Sam" holds the sub-task "review goals" and its 12 January occurrence holds "send deck"
- **THEN** 12 January shows both, 19 January shows only "review goals"

#### Scenario: Progress
- **WHEN** a repeating todo holds two standing sub-tasks, one done, and three kept occurrences
- **THEN** it shows 1/2

### Requirement: Opening a series
Opening a repeating card SHALL show the series with its current occurrence selected, or its last occurrence when it has ended, and SHALL offer steps to the previous and next occurrences, which SHALL show skipped, done, written-in and untouched occurrences as such. The step controls SHALL be drawn icons, reachable by keyboard and named for screen readers and by tooltip.

#### Scenario: Stepping back
- **WHEN** Lena opens "1:1 with Sam" on 14 January and steps back once
- **THEN** 12 January is selected, with what was written in it

#### Scenario: Stepping forward to an untouched date
- **WHEN** Lena steps forward to 26 January, which nobody touched
- **THEN** 26 January is shown with the standing items only, and nothing is stored until Lena writes in it

### Requirement: A repeating card on the board
A repeating card SHALL show a repeat icon, named for screen readers and by tooltip with its rule in words, and the date (and time, if it has one) of its current occurrence in place of its own date. An ended series SHALL show that it has ended.

#### Scenario: Next date shown
- **WHEN** "water plants" is current on 7 March
- **THEN** its card shows the repeat icon and 7 March, and the tooltip reads every 3 days

### Requirement: Changing or removing a rule
A person who can edit a series SHALL be able to change its rule, its date or its end, or remove the rule. The change SHALL apply to the whole series. Kept occurrences SHALL keep their dates and everything written in them, even where the new rule no longer falls, and SHALL be listed among the occurrences at their dates. Removing the rule SHALL leave a card with its own date and keep its kept occurrences.

#### Scenario: Monday becomes Tuesday
- **WHEN** "1:1 with Sam" has a written 12 January occurrence and its rule changes to every week on Tuesday
- **THEN** its occurrences are now Tuesdays, and 12 January is still listed with what was written in it

#### Scenario: Removing the rule
- **WHEN** a person removes the rule from a series with two kept occurrences
- **THEN** the card no longer repeats, shows its own date, and still holds the two occurrences

### Requirement: A series with a time keeps its local time
The occurrences of a series with a time SHALL each fall at that local time in the card's time zone, so that a change of clocks in that zone does not move them. Each viewer SHALL see each occurrence converted to their own zone.

#### Scenario: Clocks change
- **WHEN** a series repeats every Monday at 10:00 in Europe/Madrid across the end of March
- **THEN** it is at 10:00 Madrid time both before and after the change

#### Scenario: Seen from elsewhere
- **WHEN** Sam, in America/Argentina/Buenos_Aires, views that series in January
- **THEN** each occurrence is shown at 06:00, with 10:00 Madrid alongside

### Requirement: Rules are checked by the database
The database SHALL refuse a rule that is not one of the allowed shapes, a rule on an undated card, an occurrence on a date the series does not fall on at the time it is first kept, and two kept occurrences of one series on the same date.

#### Scenario: Wrong date
- **WHEN** a client asks to mark done a Wednesday of a series that falls only on Mondays
- **THEN** the database refuses it and nothing is stored
