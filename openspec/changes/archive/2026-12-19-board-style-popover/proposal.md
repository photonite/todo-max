# Proposal

## Why

Board color and surface controls are currently shown inline, and an existing board must enter edit mode before reaching them. A single style control that opens a focused popover would make board styling easier to find and closer to the notes' styling interaction, while keeping board-specific choices and preview.

## What Changes

- Add one accessible style control in the existing board editor's heading row, available to people who can manage the board without entering name-edit mode.
- Put the Add Board name input in its heading row and match both board name fields to the note title field; the existing-board input replaces the displayed name when its edit pencil is selected.
- Show only the existing board's name in the editor heading, without a "Board:" prefix.
- Align the close button in both the board editor and Add Board sheet with the other actions in their heading rows.
- Give the open board's header title a larger maximum width on desktop while preserving its phone layout.
- Put the existing board color, surface pattern and surface tint controls in one compact popover opened by that control, using the note styling panel as the layout reference.
- Put the same control and popover in the Add Board form.
- Keep the board preview visible and updating while the popover is open. Preserve current save behavior: existing boards save each choice immediately; Add Board keeps choices in the draft until submission.
- Escape and outside click close only the popover, leaving the board editor or Add Board form open.
- On phones, show the shared emoji picker as a full-width bottom sheet matching the board style popover; retain its trigger-relative placement on larger screens.
- Use a shared picker base for emoji, dates, styles and board selection: an outside click dismisses the picker without activating the underlying control. Animate opening and closing unless reduced motion is requested.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `boards`: Board styling choices move behind one style control and popover in both existing-board editing and board creation.
- `ink-emoji`: The shared emoji picker adopts the board style popover's bottom-sheet presentation on phones.

## Impact

- `src/app/_components/board-flags.tsx`: board editor and Add Board style-control interaction.
- `src/app/_components/emoji-picker.tsx`: responsive shared emoji picker presentation.
- Shared picker, note and date components: consistent dismissal and motion.
- Board and shared emoji-picker browser coverage, including popover dismissal, preview updates and phone panel layout.
- `openspec/specs/boards/spec.md`: clarify the editor and creation behavior.
