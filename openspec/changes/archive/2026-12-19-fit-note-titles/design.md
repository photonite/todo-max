## Context

Titles are rendered with `break-words` (overflow-wrap) at a fixed size per note size. CSS cannot size text from the length of its longest word, so a narrow column breaks ordinary words.

## Decisions

- **A small client hook, `useFitTitle`,** measures the longest word with a canvas `measureText` using the title's computed font, compares it with the element's `clientWidth`, and sets a `font-size` scaled by the ratio, never below 14px. Canvas avoids a layout pass per attempt.
- **A `ResizeObserver` on the title** reruns it when the width changes, which covers rotation, window resizes and the board changing columns. The font is not touched when the word fits, so wide screens look as they do today.
- **Mid-word breaking stays on as `overflow-wrap: anywhere`** so the last resort still works, but only reaches words wider than the column at the floor.
- **Measuring needs the web font.** The hook waits for `document.fonts.ready` once, then measures.
- **One hook, three places:** the board note, the open note and the search tile.

## Risks

- Many notes means many observers. Each is cheap, and the hook skips work when the width is unchanged.
- A title edited in place changes its longest word, so the hook depends on the title text too.
