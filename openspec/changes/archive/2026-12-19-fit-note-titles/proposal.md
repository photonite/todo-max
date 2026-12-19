# Proposal

## Why

On a phone the board has two columns, so a note's title column is only about 100px wide. Ordinary words such as "subtask" or "Improvement" do not fit at the normal size and are cut in the middle ("subtas-k", "Improvemen-t"). The comment field beside the activity is also squeezed on a phone, and its placeholder wraps.

## What Changes

- A title keeps its normal size. When its longest word does not fit the width it has, the title's font shrinks just enough for that word to fit, down to a floor of about 14px.
- Only a word that still does not fit at the floor (a very long word or an address) is broken in the middle, so it never leaves the note.
- This applies to a note's title on the board, in the open note and in the search results.
- The comment field and its placeholder fit a narrow screen without the placeholder wrapping.

## Capabilities

### New Capabilities

### Modified Capabilities
- `todos`: titles stay whole-word readable in narrow notes.
- `comments`: the comment field fits a narrow screen.

## Impact

- `src/app/_components/todo-row.tsx` (board note title), the open note's title, `search-result.tsx`, and a small shared hook that measures the longest word and sets the font size.
- The comment input in `timeline.tsx` and its styles.
- No data, no migrations, no new dependencies.
