# Design

## Context

See proposal.md for the motivation. How it works now:

- `NewTodoDialog` ([new-todo.tsx](src/app/_components/new-todo.tsx)) renders `TodoForm` in a `Sheet`. `TodoForm.submit` starts a tracked operation and calls `tracked.onSubmitted`, which adds the pending tile, closes the sheet, and then opens the card: `freshSeeds.set`, the `fresh-card` cookie, the `OPEN_FRESH` event and `router.push`.
- The pad color comes from a module-level store (`next`, `turn()`), and `turn()` runs from `onSaved` after any submission.
- `TodoForm` is uncontrolled. It freezes its first values in `opened`, and it closes itself (`onCancel`) when the operation it submitted leaves the owner's list (`submitted.current` in `useLayoutEffect`).
- The same dialog is reopened by `OperationStatus` for Recover draft, with `initial` set from the failed snapshot.
- The submit button is first in the DOM and the row is `flex-row-reverse`, so it is the form's default button for Enter and sits visually on the right.

## Goals / Non-Goals

**Goals:**
- Three outcomes from one form: stay, write another, open. The first two skip all card-opening work.
- A fresh draft after "write another" with no stale state from the previous one.

**Non-Goals:**
- Changing how a card is saved, its API, or the pending-tile and drop animation.
- A "keep adding" preference or any remembered state across sessions.
- The inline add row inside a card, and the edit form.

## Decisions

**1. A submit mode on `TodoForm`, passed to `onSubmitted`.** `mode` is `"stay" | "again" | "open"`. It is read from the submit event's submitter (`event.nativeEvent.submitter`'s `data-mode`) and defaults to `"stay"`, so Enter in the title, which triggers implicit submission through the first submit button, needs no special case. The two new controls are submit buttons that come later in the DOM than the primary one, so the primary stays the default. Cmd/Ctrl+Enter is a keydown on the form that calls `requestSubmit(againButton)`, so validation, the busy guard and the operation start are shared. This was chosen over three separate click handlers that each re-run the logic, because a single `submit` keeps validation and the unsaved-draft logic in one place.

**2. The open path alone keeps the card-opening code.** In `NewTodoDialog.onSubmitted`:
- `stay`: `pending.add`, then close, then `onSaved` (turn the pad, clear filters).
- `again`: `pending.add`, then `onSaved`, then re-arm (decision 3), with no close.
- `open`: exactly today's code.

`onFailed` clears `freshSeeds` and the `fresh-card` cookie, which would hurt another card that is opening (an unrelated failed save clearing its seed). It now clears them only for a draft submitted with `open`, and only for that draft's id.

**3. Re-arm by remounting the form with a key.** `NewTodoDialog` keeps a counter, and the form gets `key={counter}` with `initial = { title: "", description: "", dueDate: "", color, kind }`, where `color` is the new pad color (the prop changes after `turn()`) and `kind` is the kind just submitted. Remounting unmounts the old form, which drops its `owner.subscribe` effect and `submitted` guard, so the earlier card's save landing cannot close the new sheet. This was chosen over resetting the fields by hand: the form is uncontrolled, and its hidden state (look, size, frame, chosen kind, `opened`, unsaved check) would otherwise all need clearing. The cost is one remount per card. Paper, frame and size reset with it on purpose, since they belong to the card just made.

**4. A scope per draft.** `scope` becomes `note-create:${useId()}:${counter}`, so cards written in a row don't share a scope with each other in the activity list. The recovered draft is unaffected, since it takes its own snapshot.

**5. Focus.** After re-arming, the title is focused with the existing `data-autofocus` attribute. `Sheet` only focuses `[data-autofocus]` when it mounts, so the re-armed form focuses its own title in a layout effect on mount. The first sheet keeps today's behavior.

**6. Controls.** On the new-card sheet all four are `iconButton`s with `aria-label` and `data-tooltip`, drawn as small tilted notes with a soft shadow, each in its own component file in [glyph/](src/app/_components/glyph), like every other glyph, and re-exported by [glyphs.tsx](src/app/_components/glyphs.tsx) (no build step or loader): `StickGlyph` (a yellow note with a red pushpin, a little larger as the primary), `AnotherGlyph` (a pinned yellow note with a green one in front and a plus), `OpenGlyph` (a lilac note with a corner arrow) and `CancelGlyph` (a pink note with a cross). Stick it and Cancel keep their accessible names (`newTodo.submit`, `common.cancel`), so the `Recover draft for Stick it: …` label and the e2e selectors don't change. The tooltips for the other two avoid the words "Stick it" ("Open it once stuck", "Write another once stuck"), because a name match for "Stick it" is a substring match and would otherwise find three buttons. The edit form keeps its text buttons; only the create sheet changes.

**7. The hint goes.** `afterCreateHint` and its paragraph are deleted, with the key in all three message files. It described the open-after step that is no longer the default.

## Risks / Trade-offs

- **Habit change:** people who relied on the card opening after Stick it now have to choose the open control. → It is one icon, and Enter is faster for everyone else. The change is called out in the proposal as breaking behavior.
- **Many e2e specs click Stick it and then expect the card's screen.** → They switch to the open control where they need the card, and the rest stay on the board. Listed in tasks.
- **Rapid saves:** several creates in flight at once. → Each draft gets its own client id and scope, as every card does today, and the pending tiles show each one. Whether `create_personal_card` ignores a repeated `p_id` was not checked; nothing here sends one twice.
- **Recover draft with `again`:** a recovered draft reopens in the same dialog, so Cmd+Enter there writes another card on the board it came from. → This is fine, and the board and shared flag are carried from the draft's snapshot.
- **Remount flicker:** the form replaces itself in the same render, and the sheet stays mounted, so there is no flash. The pad's tear animation is the cue.

## Migration Plan

None: no data, API or route change. Roll back by reverting the PR.
