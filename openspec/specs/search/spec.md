# search Specification

## Purpose

Lets a person find a note or todo among all the boards they can see, by what it says, and go straight to it.

## Requirements

### Requirement: Search covers every board the person can see
The system SHALL search the titles and descriptions of the notes and todos the person can see, and the titles and descriptions of their subtasks, on all of their own boards and on every shared board they have joined. It SHALL NOT return anything the person cannot already open.

#### Scenario: A note on another board
- **WHEN** a person on one board searches for a word that appears only in a note on another of their boards
- **THEN** that note is in the results, with the name of its board

#### Scenario: A shared board
- **WHEN** a person searches for a word in a card on a shared board they have joined
- **THEN** the card is in the results, marked with that board

#### Scenario: A board they left
- **WHEN** a person has left a shared board
- **THEN** none of its cards are in their results

#### Scenario: A subtask's description
- **WHEN** a person searches for a word that appears only in a subtask's description
- **THEN** the subtask is in the results, with the part of the description around the match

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
Searching every board SHALL search every card the person can see on any board, done cards and subtasks included, from whichever board it was turned on. The board search SHALL search only the open board.

#### Scenario: No scope chosen
- **WHEN** a person types in the board search without pressing the scope button
- **THEN** only the open board's notes are searched

#### Scenario: Scoping to the open board
- **WHEN** a person searching every board presses the scope button
- **THEN** the open board's notes show, narrowed by the same words and filters

#### Scenario: No board to scope to
- **WHEN** an address for every board's search names no board
- **THEN** it opens on the person's first board, searching every board, with no back button

#### Scenario: Widening again
- **WHEN** the person presses the scope button again
- **THEN** the same words are searched across all cards

### Requirement: Search page
Every board's search SHALL be the board's page with every board on, at the search page's address holding the words and the board it came from, so it can be bookmarked, reloaded or shared. Its matches SHALL lie on the board's surface like notes, each tagged with its board, with their count, or say that nothing matches. When the address names a board, a back button SHALL return to that board with the search cleared and closed.

#### Scenario: A bookmarked search
- **WHEN** a person opens a saved address for every board's search for "boots"
- **THEN** the board opens with "boots" in the field, searching every board

#### Scenario: Nothing found
- **WHEN** the words match nothing on any board
- **THEN** the page says so

#### Scenario: Back to the board
- **WHEN** a person on every board's search opened from a board presses the back button in the bar
- **THEN** that board's notes show, all of them, and the search is cleared and closed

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

### Requirement: Board search in the header
The system SHALL offer a search button in the board header, just before the sort button, and Ctrl or Cmd and K anywhere in the app. Opening it SHALL turn the header into a search bar with its field focused: the field takes the place of the new-note button, the board name and the sort button, and the status, owner and for filters sit on its right. While empty, the field SHALL name the board it searches.

#### Scenario: Opening with the button
- **WHEN** a person clicks the search button on a board
- **THEN** the new-note button, the board name and the sort button are replaced by a focused search field, with the filters to its right and the bell and account menu still in the header

#### Scenario: Opening from the keyboard
- **WHEN** a person presses Ctrl or Cmd and K on a board
- **THEN** the search bar opens with its field focused

#### Scenario: Where you are
- **WHEN** the search bar is open on "Trip to Bariloche" with nothing typed
- **THEN** the field's placeholder names "Trip to Bariloche"

#### Scenario: On a phone
- **WHEN** a person opens the search on a 375 pixel wide screen
- **THEN** the field fills the header between a back button and one filters button, the bell and account menu are hidden until the search closes, and the page does not scroll sideways

#### Scenario: Sort on a phone
- **WHEN** the search is closed on a 375 pixel wide screen
- **THEN** the header shows the search and sort buttons side by side

### Requirement: Board search narrows the board as you type
The system SHALL hide the board's notes that do not match the search text, on every change to the text, without leaving the board or reloading it. A note SHALL match when its own title or description, or the title or description of any subtask under it, at any depth, contains every word typed, with the same matching rules as search. The text SHALL narrow together with the other filters.

#### Scenario: Typing
- **WHEN** a person types "tent" in the board search
- **THEN** only notes whose title or description, or a subtask's title or description, contains "tent" stay on the board, and each further letter narrows them again

#### Scenario: Only in a subtask's description
- **WHEN** "Pack the bags" has a subtask "gear" whose description says "borrow Ana's tent", and a person types "tent"
- **THEN** "Pack the bags" stays on the board with "gear" marked

#### Scenario: With a filter
- **WHEN** a person has the doing filter on and types "tent"
- **THEN** only notes that are in progress and match "tent" are shown

#### Scenario: Nothing on this board
- **WHEN** no note on the board matches the text and filters
- **THEN** the board says nothing matches, and offers to search all boards for the same text

### Requirement: Done cards show while searching the board
The system SHALL include done cards in the board search while any text is typed, whatever the status filter would hide by default. With the field empty, done cards SHALL follow the status filter as before.

#### Scenario: A finished todo
- **WHEN** a person with no status filter types the title of a todo they finished
- **THEN** the done todo is shown on the board, marked as done

#### Scenario: Clearing the text
- **WHEN** the person clears the text
- **THEN** done todos are hidden again unless the done filter is on

### Requirement: The matching subtask is shown on its note
When a note matches only through a subtask, by its title or its description, the system SHALL mark that subtask on the note. Where the note does not show the subtask, because it is small or the subtask is not among those it lists, the note SHALL show the matching subtask's title on one added line.

#### Scenario: A listed subtask
- **WHEN** "Pack the bags" lists the subtask "tent" and a person searches for "tent"
- **THEN** "Pack the bags" is shown with "tent" marked among its subtasks

#### Scenario: A subtask the note does not show
- **WHEN** a small note has a subtask "tent pegs" and a person searches for "pegs"
- **THEN** the note is shown with one added line naming "tent pegs"

### Requirement: Closing and keeping the board search
The search text SHALL belong to the board it was typed on. It SHALL survive opening and closing a note and reloading, with the bar open, and SHALL be cleared when another board is opened. Escape or the phone's back button SHALL clear the text and close the bar; a clear button SHALL empty the field and keep it open. An empty field SHALL close when focus leaves it; a field with text SHALL stay open.

#### Scenario: Back from a note
- **WHEN** a person searching for "tent" opens a note and closes it
- **THEN** the bar is open with "tent" and the board is still narrowed

#### Scenario: Another board
- **WHEN** a person searching for "tent" arrives on another board
- **THEN** the search is closed and empty there, and the other filters are kept

#### Scenario: Escape
- **WHEN** a person presses Escape in the search field
- **THEN** the text is cleared, the new-note button, board name and sort button come back, and the other filters stay as they were

#### Scenario: Clicking away
- **WHEN** a person opens the search, types nothing and clicks the board
- **THEN** the search bar closes

#### Scenario: Clicking away while searching
- **WHEN** a person has typed "tent" and clicks the board
- **THEN** the bar stays open with "tent"

### Requirement: Matches are highlighted on the board's notes
While text is typed, the words found SHALL be highlighted where they are on the board's notes: in titles, descriptions, listed subtasks and the extra subtask line, with the same matching rules as search.

#### Scenario: In a title
- **WHEN** a person types "tent" and "Return the tent" shows
- **THEN** "tent" is highlighted in its title

#### Scenario: Cleared
- **WHEN** the text is changed or cleared
- **THEN** only the new words are highlighted, or nothing

### Requirement: Searching every board from the board search
The search field SHALL carry a scope button, with a tooltip, showing where it searches: this board, or every board. Pressing it SHALL switch to the other in place: the header, the field and the filters SHALL stay as they are, keeping the words and the filters, and only the notes below SHALL change, to every board's matches or back to the board's notes. The address SHALL change with it, so the browser's back button switches back. Pressing Enter in the field SHALL NOT leave the board.

#### Scenario: All boards
- **WHEN** a person typing "passport" presses the scope button
- **THEN** the notes below give way to "passport" searched across every board, the button shows every board, and the field still holds "passport"

#### Scenario: Between every board and this board
- **WHEN** a person searching "gas" with a filter on switches to every board, back to this board, and to every board again
- **THEN** the field holds "gas" and the filter stays on each time, the header is never drawn again, and each switch shows at once once every board was read while typing

#### Scenario: Back from all boards
- **WHEN** a person searching every board presses the browser's back button
- **THEN** the board's notes show again, narrowed by the same words, with the scope button showing this board

#### Scenario: Enter
- **WHEN** a person presses Enter in the board search
- **THEN** the board stays open and narrowed
