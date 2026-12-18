## 1. Matcher

- [x] 1.1 Write the text normaliser (case, accents, Arabic folding) with unit tests for each folding rule
- [x] 1.2 Write the matcher: all words must match, over title, description and subtask titles, with the ordering in the design, and unit tests (case, accents, word order, Arabic variants, subtask result carries its note, done included, empty query)
- [x] 1.3 Add the scope rules (all boards or one board id) and a test that a left shared board contributes nothing

## 2. Results

- [x] 2.1 Build the shared result row: colour, title with the match marked, board tag in the board's colour, note for a subtask, snippet for a description match, own-script direction
- [x] 2.2 Work out where a result leads (board and card) from the loaded data and reuse the card-opening link code; test a card on several boards, a shared card and a subtask

## 3. Quick search

- [x] 3.1 Add the header icon beside the filters and the popover with field, scope icon toggle and the best matches
- [x] 3.2 Keyboard: Ctrl or Cmd K opens, arrows move, Enter opens a result, Escape closes; handled once in the app frame without hijacking text fields
- [x] 3.3 Phone layout: full-width sheet under the header with no sideways scroll at 375px
- [x] 3.4 "See all" goes to the search page with the same query and scope

## 4. Search page

- [x] 4.1 Add `/search` under the app layout reading `q` and `scope`, grouped by board with counts and colours
- [x] 4.2 Reuse the status, owner and assignee filters on the page with their own state, and test that the board's filters are untouched
- [x] 4.3 Empty query hint, no-match message, and the widen-to-all-boards offer from a one-board scope
- [x] 4.4 Loading state for the page

## 5. Messages and checks

- [x] 5.1 Strings in en, es and ar, including tooltips and accessible names, checked in Arabic for direction
- [x] 5.2 Browser checks (scratch suite): finds a note on another board, a shared card and a subtask; narrows to one board; opens a result on another board; bookmarked address; keyboard use
- [x] 5.3 Run lint, types and unit tests; update `README` docs list and the `search` and `board-filters` main specs on archive
