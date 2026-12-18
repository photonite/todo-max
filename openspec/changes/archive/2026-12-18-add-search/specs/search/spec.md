# Search Specification

## Purpose

Lets a person find a note or todo among all the boards they can see, by what it says, and go straight to it.

## ADDED Requirements

### Requirement: Search covers every board the person can see
The system SHALL search the titles and descriptions of the notes and todos the person can see, and the titles of their subtasks, on all of their own boards and on every shared board they have joined. It SHALL NOT return anything the person cannot already open.

#### Scenario: A note on another board
- **WHEN** a person on one board searches for a word that appears only in a note on another of their boards
- **THEN** that note is in the results, with the name of its board

#### Scenario: A shared board
- **WHEN** a person searches for a word in a card on a shared board they have joined
- **THEN** the card is in the results, marked with that board

#### Scenario: A board they left
- **WHEN** a person has left a shared board
- **THEN** none of its cards are in their results

### Requirement: Matching
The system SHALL match ignoring case and accents, SHALL treat Arabic letter variants (such as alef forms, ya and alef maqsura, ta marbuta and ha, and diacritics) as equal, and SHALL require every word typed to appear, in any order. An empty or blank query SHALL return nothing.

#### Scenario: Case and accents
- **WHEN** a person types "cafe budget" and a note is titled "Presupuesto del Café, budget"
- **THEN** the note matches

#### Scenario: Words in any order
- **WHEN** a person types "tent pack" and a note is titled "Pack the tent"
- **THEN** the note matches

#### Scenario: Arabic variants
- **WHEN** a person types a word with a plain alef and a note has the same word with a hamza on the alef
- **THEN** the note matches

### Requirement: Scope
The system SHALL search all cards by default, meaning every card the person can see on any board, done cards and subtasks included. It SHALL offer one choice, an icon with a tooltip, to scope the search to the board that is open, and SHALL limit a search to a board only when the person has chosen that. Changing the scope SHALL keep the query.

#### Scenario: No scope chosen
- **WHEN** a person types a query without choosing a scope
- **THEN** cards from every board they can see are searched

#### Scenario: Scoping to the open board
- **WHEN** a person on a board turns on the one-board scope and searches
- **THEN** only cards on that board are in the results, and the scope choice shows that it is on

#### Scenario: No board to scope to
- **WHEN** the search page is opened from an address that names no board
- **THEN** the scope choice is not shown and every card is searched

#### Scenario: Widening again
- **WHEN** the person turns the one-board scope off
- **THEN** the same query is searched across all cards

### Requirement: Quick search
The system SHALL offer a quick search from one header button, which also holds the filters, and from the keyboard with Ctrl or Cmd and K. It SHALL show a field, the scope choice (naming the board), the filters and the best matches, SHALL update as the person types, and SHALL be usable by keyboard alone: arrows move between results, Enter opens one, and Escape closes it. On a small screen it SHALL fill the width under the header.

#### Scenario: Opening from the keyboard
- **WHEN** a person presses Ctrl or Cmd and K anywhere in the app
- **THEN** the quick search opens with its field focused

#### Scenario: Choosing a result
- **WHEN** a person picks a result on a board other than the one open
- **THEN** that board opens with the card opened

#### Scenario: Seeing everything
- **WHEN** a person has more matches than the quick search shows and chooses to see them all
- **THEN** the search page opens with the same query and scope

### Requirement: Search page
The system SHALL have a search page whose address holds the query and the scope, so it can be bookmarked and the back button returns to it. It SHALL list every match grouped by board, each group with its board's name, colour and number of matches, and SHALL say so when nothing matches. It SHALL offer a field to change the query and the scope choice.

#### Scenario: A bookmarked search
- **WHEN** a person opens a saved address for a query and scope
- **THEN** the page shows that query's results for that scope

#### Scenario: Nothing found
- **WHEN** a query matches nothing in the chosen scope
- **THEN** the page says so, and if the scope is one board it offers to search all boards

### Requirement: What a result shows
Each result SHALL show the card's colour, its title with the matching words marked, the board it is on as a tag in the board's colour, and, for a subtask, the note it belongs to. A match inside a description SHALL show the start of the matching text. Titles and text SHALL be shown in the direction of their own script.

#### Scenario: Match in a description
- **WHEN** a card matches only through its description
- **THEN** the result shows the card's title and the part of the description around the match

#### Scenario: A subtask
- **WHEN** a subtask matches
- **THEN** the result shows the subtask's title with the note it is under, and choosing it opens that subtask in its note

### Requirement: Done cards are searchable
Search SHALL include done cards, shown as done, even though the board hides them by default.

#### Scenario: A finished todo
- **WHEN** a person searches for the title of a todo they finished
- **THEN** the todo is in the results, marked as done

### Requirement: Search page filters
The search page SHALL offer the same status, owner and assignee filters as the board, with the same rules for combining and clearing, narrowing its results.

#### Scenario: Filtering results
- **WHEN** a person filters the search page to doing
- **THEN** only matching cards that are in progress are listed
