# Tasks

## 1. The export shape and its readers

- [ ] 1.1 Add the in-memory export types (`version`, `exportedAt`, scope, optional board, nested cards, each optional detail) in `src/lib/export/` and verify with a type-level test that a turned-off detail is absent from the type's output
- [ ] 1.2 Add the option parsing for the query string (format, comments, activity, people, attachments, arrangement, sub-cards, shared) with defaults all on and arrangement refused for Markdown; verify with unit tests for defaults, unknown values and the Markdown case
- [ ] 1.3 Add the loader for a card tree: `todo_overview()` for the visible tree and people, then comments, activity, attachments and arrangement for those ids through the person's session; verify with a unit test that an invited sub-card exports with no ancestor and no hidden address
- [ ] 1.4 Add the loader for a board (own and shared, without Unsorted), honoring the shared-cards option and the card-count ceiling; verify with unit tests for a shared board, a card the person cannot open, and a board over the ceiling

## 2. Renderers

- [ ] 2.1 Add the JSON renderer, leaving turned-off details out rather than empty; verify with tests for a todo and a note on one board, the version key, and an absent-not-empty activity
- [ ] 2.2 Add the Markdown renderer: done and open marks for todos, none for notes, description beneath, nested sub-cards, chosen comments, activity, people and attachments under their card, labels from the message catalogs, right-to-left text kept as written; verify with tests for marks, two levels of nesting, and an Arabic card
- [ ] 2.3 Add file-name building (sanitizing, length cap, date, localized fallback, `filename*` encoding); verify with tests for "trip / Rome: ideas", an all-unsafe title, and a Spanish and an Arabic title

## 3. Routes

- [ ] 3.1 Add `GET /api/export/card/[id]` and `GET /api/export/board/[id]` returning an attachment with `Cache-Control: no-store`, 401 when signed out, 400 on a bad id, a "can no longer see it" answer when access is lost, and a too-large answer over the ceiling; verify with route tests for each status and for the headers
- [ ] 3.2 Verify an export creates no activity entry, notification or other write, with a test that counts rows before and after

## 4. Controls

- [ ] 4.1 Add the export entry to the card menu and the board menu (not on Unsorted), as an icon with a label, keyboard operable; verify with a component test and by checking Unsorted has none
- [ ] 4.2 Add the choices panel (format, details, working state, error with retry, hidden arrangement for Markdown, right-to-left layout) and remember the last choices in `localStorage`; verify with component tests for each option, the remembered choices, and the failure path
- [ ] 4.3 Add en, es and ar strings for the controls, the panel, the Markdown labels and the file-name fallbacks; verify the existing message-catalog parity check passes

## 5. Integration

- [ ] 5.1 Add one e2e spec: export a card with sub-cards and a board in both formats and check the downloaded files; verify it passes in the targeted suite
- [ ] 5.2 Add one e2e or integration check that a member of a shared board and a person invited only to a sub-card get no more in the file than their screen shows; verify it passes

## Workflow follow-up

- Archive the change after review; the archive adds the `export` capability to `openspec/specs/`.
- Deferred, not part of this change: print or PDF, importing a file, Unsorted export.
