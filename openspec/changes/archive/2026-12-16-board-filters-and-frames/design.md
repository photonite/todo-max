# Design

## Context

The board loads every todo the user can see, including subtasks with their assignees, in one query in `(app)/layout.tsx`, and decides there which get a note. Pins are the existing precedent for per-user state on a shared todo: a `(user_id, todo_id)` table with RLS, embedded in `TODO_COLUMNS`.

## Goals / Non-Goals

**Goals:** filtering with no extra requests; frames with the same privacy shape as pins.

**Non-Goals:** server-side filtering or pagination, filters in the URL, syncing filters between devices.

## Decisions

### Filter on the client over what is already loaded
The layout computes, per note, the facts the filters need (status group, owner id, the set of assignee ids in its subtree) with a pure function, and a client component hides notes that don't match. Alternative: query parameters and server filtering, rejected: a round trip per tap for data already on the page, and the query would be lost on `/t/<id>` routes anyway.

### Selection lives in sessionStorage
Per tab, read after mount. It survives opening a todo and reloading, and a new visit starts unfiltered, so nobody comes back a week later to a board that looks empty. Cleared on sign out.

### Matching is a pure function
`matches(facts, selection)` with OR inside a dimension and AND across them, unit tested on its own.

### Frames get their own table
`todo_frames (user_id, todo_id, frame check in (...), primary key (user_id, todo_id))`. Select, insert, update and delete only for `user_id = auth.uid()`, insert and update additionally requiring the todo to be visible to the caller, as for pins. Not added to the realtime publication, whose delete events are not filtered by RLS. Alternative: a column on `todo_pins`, rejected because a frame without a pin is normal.

### Frames are drawn outside the content box
Each frame is a `data-frame` value styled in CSS with outline or pseudo-elements outside the note's padding, so it cannot cover text or take clicks. Tape uses two corner pseudo-elements.

### One style popover
The swatch row becomes the content of a popover behind a 🎨 button, with a third row for frames. The owner sees three rows, anyone else one.

## Risks / Trade-offs

- A filter hides a todo someone just created or was assigned → a new todo clears the filters, and the active state is always visible in the header.
- Color and paper become one tap further away → they are changed rarely, and the row no longer fits more choices.

## Migration Plan

One additive migration. Back up the local database first. Rollback drops the table.
