# Proposal

## Why

Boards now multiply: a person has their own boards and the shared boards they have joined, each with many notes and todos. Finding one means remembering which board it is on and scanning it. The board only filters by status, owner and assignee, and only on the board that is open. There is no way to ask "where is the budget note?".

## What Changes

- Add **search** over everything the person can see: titles and descriptions of notes and todos, and the titles of their subtasks. Matching ignores case and accents, handles Arabic letter variants, and treats each word on its own.
- Search **all cards** by default: every card the person can see, whichever board it is on (their own boards and the shared boards they have joined), done cards and subtasks included. One choice, scope, narrows the search to the board that is open.
- Two ways in, sharing one set of results and one way of matching:
  - A **quick search** opened from an icon in the header or with Ctrl/Cmd+K: a field with a scope choice and the best few results. Choosing a result goes to its board and opens the card.
  - A **search page** at `/search?q=…&scope=…` with every result, grouped by board with counts, the same status, owner and assignee filters as the board, and an address that can be bookmarked and used with the back button.
- Each result shows the card's colour, its title with the match marked, the board it is on as a tag in the board's colour, and, for a subtask, the note it belongs to.
- The search page and the quick search use the data the app already loads for the board list. No new database objects.
- Not in this change: searching comments, attachment names, activity or people; a server-side or full-text index; saved searches; search inside the Done archive's history beyond what is already loaded.

## Capabilities

### New Capabilities
- `search`: finding notes and todos across a person's boards, the quick search and the search page, scope, matching rules, what a result shows and where choosing it leads.

### Modified Capabilities
- `board-filters`: the same status, owner and assignee filters are also offered on the search page, narrowing its results.

## Impact

- Code: a header control beside the filters in `src/app/_components`, a new `/search` route under `src/app/(app)`, a shared matcher in `src/lib/todos`, and reuse of the board-list data loader and the filters component. A loading state for the search page.
- Messages: new strings in en, es and ar.
- Database: none. Everything searched is already loaded for the person, so nothing new is exposed and permissions are unchanged.
- Risks: loading every card for the search page costs what the board list already costs; a very large account may need the index discussed in the design. Done cards are hidden by the board's filters by default, so search must say whether it includes them (see design).
