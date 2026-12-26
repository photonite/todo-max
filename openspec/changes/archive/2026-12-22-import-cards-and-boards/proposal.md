# Proposal

## Why

Export (`export-cards-and-boards`) lets a person take a card or board out as a JSON file, but nothing brings a file back. A backup that cannot be restored is only half a backup, and a card cannot be moved to another account. Import closes the loop.

## What Changes

- A person can **import a JSON export file**. A card file brings back that card tree; a board file brings back a board with its cards.
- Everything comes in as **the person's own new cards**. Imported cards get new identities, so importing never overwrites or merges with an existing card, and importing the same file twice makes two copies.
- A card file lands in **Unsorted**. A board file creates **a new board**; if its name is taken it is renamed ("Name (2)"), and if the person already has the most boards allowed, the import is refused.
- What comes back: title, description, kind, due date, status, color, paper, frame, size, attachments, and sub-cards at every level.
- What does **not** come back, and the preview says so: **comments, activity and people** (members, assignees, invitations), and pins and positions. A card that was on a shared board in the export file comes in as a plain copy of the person's own.
- Before anything is written, the person sees a **preview**: how many cards, sub-cards and boards the file holds, and what will be left out. Nothing is created until they confirm.
- A file that is not an export, is from a newer version, is too large or holds invalid data **creates nothing**.
- Out of scope, kept for later: importing Markdown or other tools' formats, restoring people, comments or activity, pins and positions, merging into an existing board.

## Capabilities

### New Capabilities
- `import`: importing a JSON export file as new cards or a new board, what comes back and what is left out, the preview before writing, and what happens with a bad file.

### Modified Capabilities
<!-- None. Existing specs keep their requirements; import only adds a way in. -->

## Impact

- New route that reads an uploaded file, validates the whole of it, then writes; and a second mode of it that only reports the preview.
- Reuses the existing writes: card creation, sub-card creation, edit, status, attachments, board creation. No migration expected.
- A control to choose a file, with its preview and confirm step; new en, es and ar strings.
- `src/lib/export/shape.ts` becomes the shared definition of the file; import reads what export writes.
- No new dependency.
