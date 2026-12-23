# Design

## Context

See proposal.md for why and specs/export/spec.md for the behavior. Constraints from the current code:

- Clients cannot select `todos.parent_id`. The tree is only exposed through `todo_overview()`, which returns a card's parent only when the parent is also visible, and the people the screen shows on each card (`people`, `board_people`). Someone invited to a sub-card must not learn it has a parent, so an export of it has no ancestors.
- Reads go through the person's own session (`createTypedClient`), so row-level security already decides what a person can read. Mutations use `api/form-saves/**` POST routes with `authorizeSave`; an export is a read and is not a form save.
- Comments are `todo_entries` rows (author name is stored with the row, deleted ones have no body). Activity is `todo_activity`, attachments `todo_attachments`. Per-person arrangement lives in `todo_pins`, `todo_positions`, `todo_sizes`, `todo_frames` and board placement in `board_cards` / `todo_boards`.
- Locales are en, es and ar (right to left).

## Goals / Non-Goals

**Goals:**
- One read of a card tree or board into one in-memory shape; two renderers over it, so a new format is one renderer.
- The visibility rule is enforced by the database, never by export code.

**Non-Goals:**
- Print or PDF, import, Unsorted (all deferred, see proposal.md).
- Exporting file contents of attachments; only their link or Drive reference.
- Background or emailed exports.

## Decisions

**1. Read through existing visibility paths, add no new privileged function.** The export loader calls `todo_overview()` for the visible tree and people, then reads comments, activity, attachments and arrangement for those ids with ordinary selects. Alternative: a new `security definer` export function. Rejected: it is a second place that has to learn every access rule, and a mistake there leaks.

**2. A GET route handler per scope, saved by the page.** `GET /api/export/card/[id]` and `GET /api/export/board/[id]` (the default board is asked for as `default`; Unsorted is refused), with the choices as query parameters (`format`, `comments`, `activity`, `people`, `attachments`, `arrangement`, `subcards`, `shared`), answering with `Content-Disposition: attachment` and `Cache-Control: no-store`. The panel fetches the file and saves it only once all of it has arrived, so it can show a working state, say what failed (gone, too large, failed) and let the person try again, with no partial file. A plain link could do none of that. A request from another site (`Sec-Fetch-Site`) is refused, so a page elsewhere cannot start a download. Alternative: POST under `form-saves`. Rejected: it is not a save and would need the form-operations pending and recovery machinery for nothing.

**3. One in-memory shape, two renderers.** `Export = { version, exportedAt, scope, board?, cards: Card[] }` with cards nested. `toJson` serializes it; `toMarkdown` walks it. Options are applied while building, so a turned-off detail is absent from the shape and both renderers omit it with no special cases. `arrangement` is ignored by the Markdown renderer and not offered for it.

**4. Whole export built in memory, with a ceiling.** Boards are capped at 12 per person and cards nest at most 10 levels, so an in-memory build is fine. A ceiling of 2000 cards refuses the request with a message instead of truncating, per the spec. Alternative: streaming. Rejected as unneeded at this size.

**5. Remembered choices stay on the device.** The panel stores the last choices in `localStorage`. They are a convenience, not account data, so there is no migration and nothing to sync. Alternative: `user_settings`. Rejected for now: a column and a save route for a preference nobody needs on a second device.

**6. Menu entry as the app's own icon,** 📤 in OpenMoji through the existing `Icon`, with the label in `aria-label` and a tooltip, and ✅ to confirm in the panel, as the app's other confirmations do. The panel is a `Picker` popover like the board menu. It is not an editing tool, so on both it follows a vertical separator: on the card, after the look control in the toolbar; on a board, in the header of the management panel (the editor sheet), after the name and style controls. The board's own header and the phone search panel have none, so the page's crowded header is untouched.

**7. Dates in ISO 8601 in both formats,** so they are the same in every language. The only localized text is Markdown labels and the file name, via the existing message catalogs.

**8. File names:** title sanitized (path separators and reserved characters removed, trimmed, length capped), plus the date, with a localized fallback when nothing is left. Non-ASCII names use `filename*=UTF-8''` encoding so Spanish and Arabic titles survive.

## Risks / Trade-offs

- [An export shows more than the screen, through an unfiltered read] → Reads use the person's session only; a test exports as an invited sub-card member and as a board member and checks that no ancestor, address or card beyond the screen's appears.
- [Access changes between the panel and the file] → The handler checks access at read time; a card that is no longer readable gives a "can no longer see it" response and no file.
- [JSON shape becomes a contract nobody planned for] → `version` is in every file; a shape change bumps it.
- [Activity and comments make large files] → The card-count ceiling covers cards, and comments and activity are optional.
- [Markdown loses colors, paper and order] → Accepted and visible: the arrangement choice is hidden for Markdown.

## Migration Plan

No database change. The route and UI ship together; rolling back is removing them. Nothing stored changes.

## Open Questions

- Whether 2000 cards and an 80-character file name are the right limits; both are one constant each.
- Whether the JSON should include the exporter's user id and the person's chosen language. Leaning no; neither is needed to read the file.
- Unsorted export, deferred. It has no board row, so it needs its own scope entry (`scope: "unsorted"`) and probably its own sort field; the in-memory shape leaves room for it.
