# Proposal

## Why

Nothing leaves the app today. A person who wants to keep a copy of their papelitos, take them to another tool, or paste a card into a document or message has no way to do it. Two needs sit behind this: a faithful copy to keep (backup, portability) and a readable copy to use elsewhere. Printing is a separate need and is not part of this change.

## What Changes

- A person can **export a card**: the card and, by choice, everything inside it, down all its levels.
- A person can **export a board**: the board and every card on it, each with what is inside it. Unsorted has no export for now.
- Two formats: **JSON**, a lossless copy that carries a version number, and **Markdown**, a readable copy that drops what text cannot show (colors, paper, order).
- Before exporting, the person chooses **what goes in**: comments, activity, people, attachments, their own arrangement (pins, order, sizes, frames, colors, paper), sub-cards (card export) and cards from shared boards (board export). Choices can only narrow an export.
- An export holds **everything the person can see and nothing they cannot**. It is read with the person's own access, so another person's email appears only where the screen already shows it, and a card the person cannot open is not in the file.
- The export is a file download, named after the card or board, with its labels in the person's language.
- Out of scope, kept for later: printing or PDF, importing a file back, exporting Unsorted.

## Capabilities

### New Capabilities
- `export`: exporting a card or a board as JSON or Markdown, what an export contains and leaves out, the choices offered before exporting, and where the controls are.

### Modified Capabilities
<!-- None. The existing specs keep their requirements; export adds a new place to start from on cards and boards. -->

## Impact

- New read-only download route(s) for a card and for a board, checked against the person's session like the screen's own reads.
- New code to read a card tree or a board once into one in-memory shape, and two renderers (JSON, Markdown) over it.
- A control on the card's toolbar and in the board's management panel, each apart from the editing tools, with a small choices panel; new en, es and ar strings.
- No database migration expected: everything exported is already readable by the person. The design confirms this.
- No new dependency.
