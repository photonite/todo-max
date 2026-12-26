# Design

## Context

- `OpenTodo` (todo-screen.tsx, from line 91) runs about 600 lines of state and handlers before its JSX starts. The state falls into groups that barely touch each other:

  | Group | State it owns | Handlers |
  |---|---|---|
  | Optimistic card | `edited`, `optimistic`, `landedMeta`, `seen`, `seenMeta`, `attemptSeq`, `latestAction` | clears when the server catches up |
  | Note look | `styled`, `served`, `latest` | `chooseLook` |
  | Field editing | `fieldError`, `descriptionSaving`, `descriptionLanded`, `descriptionBase`, `newestEdit`, `typing` | `commitField`, `typingIn` |
  | Card actions | `mode`, `error` | `togglePin`, `startTodo`, `changeKind`, `placeOn`, `changeBoardCard`, `departTodo`, `failNotice` |

- Every action goes through `useBackgroundSave` and the operations context, so the hooks share those inputs rather than each other's state.
- `board-flags.tsx` has five importers. Its public names are `BoardFlags`, `BoardName`, `BoardPeople`, `AddBoardDialog` and `boardDraft`.
- The browser suites that cover these screens: inline-edit, note-style-instant, non-blocking-saves, board-style-popover, board-sharing, notes and delete-from-board.

## Goals / Non-Goals

**Goals:**
- No file over about 20K that isn't art or generated code.
- Each hook can be read without scrolling through the others.
- Every step keeps the full test run green.

**Non-Goals:**
- Changing behaviour, styles or translations, even small fixes found along the way. Those get noted and done separately.
- Removing unused CSS from `globals.css`. That is part of `measure-and-trim-bundle`; this change only splits the file.
- Touching the art files (`art/line.tsx`, `glyph/*`, `email/illustrations.ts`), which are generated or drawn.

## Decisions

**Hooks for logic, components for layout.**
- Logic groups become `use…` hooks in files beside `todo-screen.tsx`, e.g. `todo-screen/use-optimistic-card.ts`. A hook returns what the JSX reads.
- JSX sections only become components where a section is long and takes few props, such as the header tools and the departure confirmation.
- Rejected: one big context for the open card. It hides where values come from, and it re-renders everything on every change.

**Importers point at the new files directly.**
`board-flags.tsx` keeps only the switcher, and the five importers update their paths.
- Rejected: keeping `board-flags.tsx` as a re-export barrel. It leaves a file whose name no longer says what's in it, and it saves only five edited import lines.

**Move first, then tidy, in separate commits.**
Each split commit moves code without changing it, so the diff shows as moved lines. Renames and simplifications follow in their own commits. This makes review cheap, and `git blame` keeps working with `-M`.

**`globals.css` is cut into ordered pieces, not regrouped.**
- Each piece is a run of rules that are next to each other today, imported with `@import` in the same order, so the cascade cannot change. Tailwind inlines the imports at build time.
- Check: the CSS file the build produces is byte-identical before and after.
- Rejected: gathering rules by feature from all over the file. Moving a rule past another one of equal specificity can change which wins.

**Class-string constants only for real repeats.**
A string goes into a named constant only when the same set of classes appears three or more times. One-off long strings stay inline. Wrapping them would only add an indirection.

## Risks / Trade-offs

- [A hook boundary cuts across shared state, e.g. card actions need the optimistic setter] → The hook takes the setter as an argument. Any group that needs more than two of another group's values stays merged.
- [Merge conflicts with work in flight] → Start only after `batch-card-actions` is merged. Land the split in a few short PRs rather than one long-lived branch.
- [Moved code silently changes, e.g. stale closures when a function moves into a hook] → Moves are verbatim, the react-hooks lint rules stay on, and the covering suites run after each step.

## Migration Plan

Internal only, so there's nothing to deploy differently. Each PR can be reverted on its own.
