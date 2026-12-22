# Design

## Context

`TodoForm` starts the save through the operation owner, locks its fields, and closes only when the save has succeeded. The owner already keeps running a save after the form is gone, shows it in the save activity note, and a failed note save carries a draft that Recover draft turns back into an open form. So closing early loses nothing.

## Decisions

- **Close on submit.** After the operation starts, the form closes at once. Its remaining work (refresh on success, error on failure) moves from the form to the operation, so it runs whether or not the form is still mounted.
- **New note: a placeholder tile.** A small store (like the board deletion one, mounted in the app frame) holds notes being saved, each with its draft (title, colour, paper, frame, size, kind) and the operation id. The board renders them as tiles at the start of its grid in a saving look: slightly faded with the save note's pulse, not clickable. On success the tile stays until the refreshed board arrives, then goes, so the swap does not flash. On failure it goes at once.
- **Edit: show the edit.** The note's page keeps the edited title, description and due date locally until the refreshed data arrives. On failure it drops them and the note shows what it was.
- **No second submit.** The edit scope already refuses a second save while one is pending or unsure. A new note is a new operation each time, so several can be in flight.
- **Recover draft is unchanged.** It already reopens a failed new note or edit with the submitted values.

## Risks

- A placeholder that never goes: it is removed on success once the board refresh finishes, on failure at once, and on an account change.
- An edit shown before it is saved can differ from the server if the save is rejected as a conflict. The failure path restores the note and Recover draft shows the conflict.
