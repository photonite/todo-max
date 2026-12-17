# Design

## Context

Colors are CSS custom properties defined once with `light-dark()` in `globals.css`. `.note` overrides `--foreground` with `--ink`, which is why everything inside a note follows the note's ink. The header, notes grid and floating button are rendered by `(app)/layout.tsx`. `NewTodo` owns the sheet; the form currently picks its own random starting color.

## Goals / Non-Goals

**Goals:** change the look by changing tokens and a handful of components; keep every existing test id and accessible name so the browser suites keep their meaning.

**Non-Goals:** a component library, new fonts, animation library, any schema change.

## Decisions

### Dark notes are a token change
The dark side of each `--note-*` becomes a pastel at roughly 75% of its light lightness, and `.note` uses the dark ink in both modes. Starting values are tuned against the 4.5:1 requirement with a script over all color and muted-text pairs, not by eye. Alternative: charcoal notes with a colored edge, rejected in exploration because color is the information.

### Paper is light in both modes
Menus and sheets that are drawn as paper use the same ink as notes. Icons pick their dark variant only when they sit on the dark page, so the dark icon files are kept only if something still does, and deleted otherwise.

### Background is CSS
A `radial-gradient` dot pattern plus a vignette on the app shell, from two new tokens. No image request.

### The pad owns the next color
`NewTodo` picks the color, draws it on the pad and passes it to `TodoForm` as the initial color; after a todo is created it picks again. It is chosen on the client after mount, so server and client markup agree. The tear-off is a CSS animation on a copy of the top sheet and never delays opening the form.

### Sticky header inside the list column
`position: sticky` on the existing header, with the board background behind it. The header already sits above the grid, so no layout restructuring is needed. It leaves room between the title and the bell for the filters of the next change.

### Comment preview is read with the page
The layout already reads `todo_entries` for counts. For `commented` notifications it also reads the latest non-deleted entry by another author per todo id, through the user's own client, so RLS decides whether there is anything to show. Alternative: copying text into `notifications`, rejected because it would survive deletion and loss of access.

### Phone menus reuse the sheet
Below the `sm` breakpoint both menus render in the existing `Sheet`; above it they stay popovers.

## Risks / Trade-offs

- The new-todo control is harder to reach one-handed at the top of a phone → accepted in exploration; the header is sticky.
- Dark pastel notes are brighter than a typical dark theme → values are tokens, easy to dim further after seeing it.
- Browser suites assert some geometry and the owner photo on own notes → updated in the task that changes each.
