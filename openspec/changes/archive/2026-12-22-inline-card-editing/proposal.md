# Proposal

## Why

Creating a card and editing one are two different surfaces. The create form has no todo id yet, so a person cannot share a card, attach a file or add subtasks until after it exists, and must reopen it to do so. Editing is an all-or-nothing mode with Save and Cancel that hides the rest of the card. Both are friction on the app's most common action.

## What Changes

- Creating a card opens the card's own screen in a draft state, instead of a separate form. The card is created on the first valid title commit; nothing is saved before that, and closing with no title discards the draft.
- Once the card exists, sharing, attachments and subtasks are available on it straight away, the same as on any card.
- Title, description and due date are edited in place: selecting one makes just that field editable, and it saves on blur or Enter. Escape reverts the field, and an unchanged field sends no request.
- A failed or conflicting save keeps what was typed and offers recovery on that field only.
- Anyone on a card can edit its title, description and due date; color and paper stay owner-only. The Todo screen requirement's "edit description" for members is corrected to match.
- The whole-card Edit mode (Edit, Save, Cancel) and its "no way back while editing" rule are retired.
- A note uses the same flow, with no due date.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `todos`: creating from the list opens the draft card screen; the create, edit-in-place, todo-screen, description and writing-on-the-note requirements change; "No way back while editing" is removed.
- `form-operations`: field saves on blur, drafts that are created on the first title commit, and per-field failure recovery join the automatic-save rules; the explicit-submit and unsaved-draft rules no longer cover card text.
- `card-kinds`: creating a todo or a note opens the draft card in that kind.

## Impact

- `src/app/_components/todo-screen.tsx`, `todo-form.tsx` and `new-todo.tsx`: the draft screen replaces the create sheet; the whole-note edit mode goes.
- `pending-notes`, `todo-composer-recovery` and `edit-note-recovery`: reworked for per-field and draft saves.
- `updateTodo` and `updateDescription` in `src/app/actions.ts`: per-field use, with `descriptionVersion` conflicts handled per field. Creating from a title alone may need a client-generated id so the optimistic pending note keeps working.
- Tests and translations for every locale that mention Edit, Save and Cancel on a card.
- No new dependencies and no schema change is expected.
