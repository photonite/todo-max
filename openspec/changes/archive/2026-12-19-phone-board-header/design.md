## Context

`BoardFlags` already builds the wide-screen panel and a phone strip from the same markup. Under 640px CSS turns it into an edge strip and hides the previews, and `.board-title-wrap` is hidden so the name is on a tab at the bottom.

## Decisions

- **Logo and add button are one on a phone.** The logo's note stack is the new-note button; its smile is a plus that turns into a smile (the flattened smile becomes one bar of the plus, a second bar grows through it) while the new note is open. That frees about 50px, so the board's name stays in the first row of the header (a first try without it left 90px, and 40px at 320px, and names were cut). The sort and pin choices move into the search panel. On wide screens the logo and wordmark link to the default board.
- **One panel at every width.** The phone-only rules for `.board-flags` and `.mini` are removed, and the wide-screen panel rules apply from 0px up, sized `min(34rem, 100vw - 2rem)` with two tiles to a row.
- **Closing on a phone:** no timer. A tap outside, Escape or choosing a board closes it. Scrolling underneath is locked while it is open.
- **The edge hint tab and the bottom name tab** are removed.
- **Touch:** the pencil's hit area grows to 44px, and ordering is by long press so a scroll is not taken for a drag.

## Risks

- The panel is tall with twelve boards, so it scrolls inside itself.
- The wordmark text going away on phones is a visible change; the logo mark still identifies the app.
