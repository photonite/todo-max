# Spec Delta

## ADDED Requirements

### Requirement: Optional time of day
A card with a date SHALL be able to have a time of day, kept as a local time in a named time zone. The zone SHALL default to the zone of the device of the person who sets the time, and SHALL be changeable on the card. A card SHALL NOT have a time without a date. Clearing the date SHALL clear the time. A card with a date and no time SHALL have no zone.

#### Scenario: Set a time
- **WHEN** Lena, whose device is in Europe/Madrid, gives "dentist" on 12 January the time 10:00
- **THEN** it is kept as 10:00 on 12 January in Europe/Madrid

#### Scenario: Change the zone
- **WHEN** Lena changes the zone of "dentist" to America/Argentina/Buenos_Aires
- **THEN** it is kept as 10:00 on 12 January in Buenos Aires

#### Scenario: No date
- **WHEN** a client asks to save a time on a card with no date
- **THEN** nothing is saved and the database refuses it

#### Scenario: Unknown zone
- **WHEN** a client asks to save a zone that is not a known time zone name
- **THEN** nothing is saved and the database refuses it

### Requirement: Times shown in the viewer's zone
A card's time SHALL be shown converted to the viewer's own zone. When the viewer's zone differs from the card's at that moment, the card's own time and zone SHALL also be shown. The day shown SHALL be the viewer's local day of that moment. A card with a date and no time SHALL show the same day to every viewer.

#### Scenario: Same zone
- **WHEN** Lena, in Madrid, views "dentist" at 10:00 Madrid
- **THEN** Lena sees 12 January 10:00 only

#### Scenario: Another zone
- **WHEN** Sam, in Buenos Aires, views it
- **THEN** Sam sees 12 January 06:00, with 10:00 Madrid alongside

#### Scenario: Across midnight
- **WHEN** a card is at 23:30 on 12 January in Madrid and is viewed from Asia/Tokyo
- **THEN** it is shown on 13 January at 07:30, with 23:30 Madrid alongside

## MODIFIED Requirements

### Requirement: Overdue todos
The system SHALL mark a due date as overdue when the todo is not done and its date is earlier than the viewer's current calendar day, or, for a todo with a time, when that moment has passed. For a repeating todo, only its current occurrence SHALL be considered. The marking MUST NOT rely on color alone.

#### Scenario: Past date
- **WHEN** a todo that is not done has a due date of yesterday
- **THEN** its row and its screen show the date marked as overdue

#### Scenario: Due today
- **WHEN** a todo's due date is the viewer's current day and it has no time
- **THEN** it is not marked as overdue

#### Scenario: Time passed
- **WHEN** a todo is due today at 09:00 in the viewer's zone and it is now 09:05
- **THEN** it is marked as overdue

#### Scenario: Done
- **WHEN** a todo with a past due date is done
- **THEN** it is not marked as overdue

#### Scenario: Repeating
- **WHEN** a repeating todo's current occurrence is tomorrow and earlier occurrences were missed
- **THEN** it is not marked as overdue

### Requirement: Due date picker
The system SHALL let anyone on a card choose its date from a calendar that opens as a popup, with shortcuts for today, tomorrow and next week, and clear it from the same popup. The same popup SHALL offer an optional time, the time's zone, and a repeat rule with its end, each as a drawn icon named for screen readers and by tooltip.

#### Scenario: Pick a day
- **WHEN** the owner opens the picker and selects a day
- **THEN** the popup closes and that day is shown as the due date to be saved

#### Scenario: Shortcut
- **WHEN** the owner selects "Tomorrow"
- **THEN** the due date to be saved is the day after their current calendar day

#### Scenario: Clear
- **WHEN** the owner opens the picker for a todo with a due date and selects "Clear"
- **THEN** the todo will be saved with no due date, no time and no repeat rule

#### Scenario: Add a time and a rule
- **WHEN** a person opens the picker, selects a day, adds the time 10:00 and chooses every week
- **THEN** the card will be saved with that day at 10:00 in their device's zone, repeating weekly on that weekday

#### Scenario: Wide screen
- **WHEN** the picker is opened on a desktop-width viewport
- **THEN** it appears next to the due date, within the viewport

#### Scenario: Phone
- **WHEN** the picker is opened on a phone-width viewport
- **THEN** it appears as a sheet from the bottom of the screen
