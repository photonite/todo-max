# Design

## Context

See `proposal.md` for the motivation and `specs/boards/spec.md` for the behavior contract. `StyleFields` in `board-flags.tsx` currently renders the color and surface controls inline in both Add Board and the existing-board editor. The existing editor's name-edit state is separate from preview and style state. Both flows can be shown inside the native `Sheet` dialog. The note style panel uses the native Popover API and `.style-menu` styling; `todo-form.tsx` already guards against an outside-dismiss click also reaching and closing its containing sheet.

## Goals / Non-Goals

**Goals:**
- Keep one shared implementation for opening the board style choices in both flows.
- Keep preview state and current save behavior owned by their existing forms.
- Ensure popover dismissal does not accidentally dismiss the containing sheet.
- Present the shared emoji picker as a bottom sheet on phones while preserving its desktop placement.
- Share picker dismissal and entry/exit motion across emoji, date, style and board-selection pickers.

**Non-Goals:**
- Redesigning the board color, surface, or tint choices.
- Changing how board style values are stored or when they are saved.
- Reusing the note-style panel, whose controls and state are specific to notes.

## Decisions

- Keep `StyleFields` as the rendering for the existing choices and wrap it with a shared board-style control in `board-flags.tsx`. The wrapper owns the localized trigger, popover target, and dismissal handling; Add Board and the editor supply their existing state setters. This avoids separate popover behavior for the two flows while leaving their state and persistence distinct.
- Place the editor trigger in `PanelTitle`, gated by `canEdit` but independent of the name `editing` state. Place the same trigger with the Add Board heading. Keep the board preview outside the popover so it remains visible and updates as choices change.
- Use one `BoardNameInput` for Add Board and existing-board editing so the fields share the note title field's dashed underline styling and emoji-picker behavior. Put it in the heading row for Add Board; for an existing board, render it in place of the displayed name when the pencil activates editing. Show the existing name without a "Board:" prefix. Preserve Add Board autofocus, and existing-board save-on-blur and Enter-to-save behavior.
- Move the close action for both board sheets into their heading rows. Export a reusable `SheetCloseButton` and let `Sheet` suppress its positioned close button for these two callers; other sheets retain the existing default. This keeps close-button styling, localization, and behavior shared without coupling the board forms to sheet internals.
- Increase only the header board title's desktop maximum width from 14rem to 20rem using a desktop media rule scoped to `.board-title-wrap`; leave the phone cap and the editor-card title unchanged.
- Use a native `popover="auto"` panel with the existing `.style-menu` positioning and theme treatment. Arrange its swatches in compact grouped rows, following the note styling panel rather than retaining the board form's tall, labeled cards. This matches the established interaction and places the panel above sheet clipping without adding a dependency or custom overlay system. Use the existing localized `look.style` label for the trigger; do not introduce a Unicode emoji icon.
- Give the shared `EmojiPicker` the same full-width, bottom-anchored mobile treatment as `.style-menu`, including rounded top corners and safe-area padding. Keep its existing trigger-relative positioning on larger screens; apply the responsive layout anywhere the shared picker is used.
- Use a shared picker component to dismiss an open picker on an outside pointer interaction without sending that interaction to the underlying element. Keep Escape and selection behavior, existing-board action handlers and Add Board draft state unchanged. Animate picker entry and exit with discrete popover transitions, disabling motion when reduced motion is requested.

## Risks / Trade-offs

- [An outside click may close both the popover and its containing sheet] → Reuse the existing dismissal-guard pattern and test both editor and Add Board flows inside a sheet.
- [The full set of board choices may be taller than the available viewport] → Reuse the responsive `.style-menu` treatment, including its mobile bottom-sheet layout, and verify the panel remains usable at narrow viewport sizes.

## Migration Plan

No data migration is needed. The change only moves existing controls into a popover. Rollback consists of restoring the inline `StyleFields` rendering; persisted style values remain compatible.
