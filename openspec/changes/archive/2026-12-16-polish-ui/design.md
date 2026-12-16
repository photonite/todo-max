# Design

## Context

See proposal.md for motivation. Relevant current state:

- Styling is Tailwind 4 with two tokens (`--background`, `--foreground`) switched by a `prefers-color-scheme` media query. `body` is set to Arial. There is no component library.
- `AppFrame` renders the list in `main` and `/t/[id]` in an `aside`, full screen when narrow and a sticky column when wide. `cacheComponents` is on, and hidden routes stay mounted under `Activity`.
- Only owners have an RLS update policy on `todos`. Status changes by anyone go through `set_todo_status`, validated by `private.guard_todo`, and `private.notify_status_change` creates notifications and schedules emails from the old and new status.
- `profiles` holds `id` and `display_name`, kept in sync by a trigger on `auth.users.raw_user_meta_data` and readable by connected users. Google's photo URL is already present in that metadata. **That metadata is writable by the user themselves.**

## Goals / Non-Goals

**Goals:**
- One set of tokens drives both color modes and all six note colors, so no component branches on theme.
- Routes, URLs, permissions and existing notification rules stay as they are, apart from undo.

**Non-Goals:**
- Arranging notes, masonry layout, or virtualizing the board.
- Proxying or caching profile photos on our server.
- A handwriting font for scripts the chosen font does not cover; those fall back to the system font.

## Decisions

### Theme is a `data-theme` attribute set before first paint
A tiny inline script in the root layout reads the stored choice from `localStorage` and sets `data-theme` on `<html>`; with no choice, CSS follows the media query. Tokens are CSS variables redefined under dark. A cookie was rejected: reading it on the server would make the root layout request-dependent under `cacheComponents`, for something only the browser needs.

### Color and paper are constrained text columns, rendered through data attributes
`todos.color` and `todos.paper`, each with a check constraint. `color` has a random default, which also gives every existing row a color when the column is added; `paper` defaults to `plain`. A note renders `data-color` and `data-paper`, and CSS maps them to background and pattern per theme. No new policy is needed, since only owners can update the row.

### Tilt is derived from the todo id
A small pure function hashes the id to one of a few angles. Stable across renders and devices, nothing stored. The CSS grid keeps its cells; only the note inside rotates, so tap targets and layout do not shift.

### The lifted note reuses the existing route
`AppFrame` changes presentation only: the detail slot becomes a centered overlay with a scrim when wide, and the board is `inert` whenever a note is open. Dismissal is navigation to `/`. A native `<dialog>` was considered and rejected here, because open state belongs to the URL and the People sheet already stacks a real dialog on top.

### Undo is a database operation with its own record
A trigger records `(todo, actor, previous status, time)` in a `private` table when a todo becomes `done`, and clears it on any other status change. `undo_complete(todo_id)` locks the todo and proceeds only if the caller is that actor, still involved, within 30 seconds. It restores the previous status (or `open` if no members remain) and deletes the `done_*` notifications created by that completion, which also removes their unsent emails. `guard_todo` and `notify_status_change` recognise the undo from the private record, not from a session variable or anything else a client could set.

*Alternatives:* calling the existing reopen loses `in_progress` and notifies or emails everyone. Holding the completion in the browser until the toast expires loses it if the tab closes, and delays it for everyone else.

### Photo URLs are allowlisted when they enter `profiles`
The sync trigger copies `avatar_url` (or `picture`) only if it matches `^https://lh3\.googleusercontent\.com/`, otherwise null, and a check constraint enforces the same. Because the metadata is user-writable, rendering it unfiltered would let a user log the IP address of everyone they share with. Photos render in a plain `<img>` with `referrerpolicy="no-referrer"` and fall back to initials on error. `next/image` was rejected: it would route every photo through our server for no visible gain.

### Tooltips are one small component, no library
CSS-positioned, shown on `:hover` under `(hover: hover)` and on `:focus-visible`, `aria-hidden` because the control already carries the accessible name.

### Landing content lives on the existing sign-in page
No new routing or auth rules: signed-out visitors already end up at `/login`. `/privacy` is a static page that never calls `requireUser`.

## Risks / Trade-offs

- [Six colors times two modes is a lot of contrast pairs] → A unit test computes the ratio for every pair from the token values.
- [Undo widens which status transitions can happen] → Database tests cover wrong actor, expired window, intervening change, removed member, and that a plain `set_todo_status` still cannot move `done` to `in_progress`.
- [A recipient may see the "finished" toast before it is undone] → Accepted. The notification itself is removed; a toast already on screen is not worth chasing.
- [Loading photos from Google tells Google the viewer's IP] → Stated in the privacy policy.
- [The privacy text could promise something the app doesn't do] → It is drafted from the code and the specs, and reading it is an explicit task for the user.

## Migration Plan

One additive migration. Test on a throwaway stack, then back up the local database and apply it, verifying that existing todos are unchanged apart from the new columns and that existing users get their photos. Rolling back is dropping the columns, the private table and the function.

## Open Questions

- Which contact address the privacy policy shows. It is drafted with a placeholder and filled in during review.
