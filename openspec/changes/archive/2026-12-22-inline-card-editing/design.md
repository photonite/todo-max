# Design

## Context

Today creating and editing are separate. `TodoForm` posts a whole card in one tracked save from a `Sheet`, and `pending-notes` shows a placeholder until the real todo lands. `TodoScreen` is a 784-line component with `mode: view | edit | delete | leave | kind`; its `edit` mode swaps the text for `TodoForm` and hides everything else. Attachments, subtasks and sharing all need a todo id, which is why they are unavailable while creating. `updateTodo` saves title, description and due date together; `updateDescription` saves the description alone with `descriptionVersion` conflict detection. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- One surface for creating and editing: the card screen, with a draft state.
- Per-field saves that fit the existing tracked-save and recovery machinery.

**Non-Goals:**
- Changing board cards (`todo-row`) to edit in place; only the card screen changes.
- Changing the data model, sharing, or the look panel.
- Autosaving a draft before its title is committed.

## Decisions

**The draft stays the note-writing sheet, and becomes the card when it is created.** The pad still opens `NewTodoDialog` and `TodoForm`. Once its save returns the id the app opens the card's own screen (`/t/<id>`), where attach, share and subtasks work as on any card. Alternatives: render `TodoScreen` itself with no id (it takes a full saved todo with activity, comments, subtasks and people, so most of it would need faking), stage attachments, subtasks and invitees in the form (rebuilds three panels), or create the todo as soon as the pad is pressed (litters the database and breaks the title rule). The draft says that sharing, attachments and subtasks come after creation.

**Enter in the title, or the submit control, creates the card.** Leaving the title does not, since moving on to the description would create it half written. Description and due date typed first are sent with it. Closing an unsubmitted draft creates nothing, and a draft with typed text asks before discarding, reusing the existing unsaved-draft prompt.

**A field being edited is the text itself, not a form control.** It copies the shown text's computed font, size, spacing, padding and color onto a borderless, backgroundless textarea sized to its content, so the lines do not move, and the caret is placed from the click point with `caretPositionFromPoint`. A bordered input would change the layout the person is reading.

**A field saves on blur or Enter; Escape reverts; unchanged sends nothing.** Chosen over per-field Save and Cancel icons because it has no extra taps on a phone. Accidental saves are limited by Escape and by recovery, and the description keeps its `descriptionVersion` conflict check.

**Existing actions are reused per field.** Title and due date go through `updateTodo` with the other values unchanged; the description goes through `updateDescription`. Fields share one tracked scope and one ordering key per card, so saves go in the order they were made and a later edit of a field supersedes an earlier one; a failure is shown on the field that failed. Each save sends the whole card's text with the description only counted as changed when it is.

**The client names the new card, so it opens at once.** The form generates the card's id, and the create action accepts it (a migration adds an optional id to both create functions; a taken id fails the insert). The form is submitted, a saving tile shows on the board as before, and the card's screen opens straight away, drawn from a seed of what was written (`freshSeeds`, read by the same skeleton that draws a card from the board). The seed is marked fresh: the parts written show as written, and bars stand in only for what is still loading (the author and the activity). The form closing and the card showing happen in one render (an `OPEN_FRESH` event the app frame answers), so the board is never seen between them. The page that wrote the card leaves a short-lived cookie naming it, so the card's server render gives the save a few seconds to land instead of saying the card is not there; the screen clears the cookie when it loads. (A mark in the URL was rejected: Next rewrites the address after each refresh and keeps it.) Alternatives: wait for the server's id and then navigate (shows a skeleton while the page loads), or render the full screen with no id (it takes a saved todo with activity, comments, subtasks and people).

**No view transition.** One was tried (the form's note morphing into the card). The card's page takes longer than a held transition can wait, so the board showed between the form and the card; the instant card in one render replaced it.

**Retire whole-note edit mode.** `mode: "edit"` and the "no way back while editing" rule go from the card screen. `TodoForm` stays for drafts and for `edit-note-recovery`, which reopens a failed edit after the card was left; field saves record the same recovery snapshot as before.

**Rights follow "Edit in place".** Anyone on the card edits all three fields; color and paper stay owner-only. The stale "edit description" wording for members in the Todo screen requirement is fixed.

## Risks / Trade-offs

- [Accidental saves from tapping away] → Escape reverts, unchanged fields send nothing, and edits are recoverable.
- [Two people editing one description] → the existing `descriptionVersion` check surfaces a conflict on that field and keeps both texts.
- [Size of the rewrite in `todo-screen.tsx`] → land it in steps: in-place editing of saved cards first, then the draft.
- [Abandoned drafts] → none are stored; a draft exists only in the open screen.
- [Many tests and translations mention Edit, Save and Cancel] → update them with the change, in every locale.

## Open Questions

- Whether the draft is a route (so reload keeps it) or only in-page state. In-page state is assumed.
- Whether subtasks apply to notes. The existing specs do not say, and this change keeps whatever the card screen already does.
