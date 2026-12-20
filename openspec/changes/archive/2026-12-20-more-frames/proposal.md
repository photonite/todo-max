# Proposal

## Why

The frames are mostly decoration (flowers, moon, wedding). None says what a note means at a glance: that it is urgent, an idea, done, or due. Four meaning-first frames make a busy board scannable.

## What Changes

- Four new sticker frames: **urgent** (red exclamation mark), **idea** (lightbulb), **done** (green tick) and **deadline** (clock).
- They appear in the frame picker's sticker group, with names in English, Spanish and Arabic.
- They work like every other sticker frame: private by default, shared when a board shares styling, drawn over a corner with a border in the sticker's colours, never hiding the title.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `todo-frames`: four more frames.

## Impact

One migration widening the frame check on `todo_frames` and the `shared_frame` check on shared board data (it reaches production on the next `main` push and only widens a constraint), `FRAMES` and `STICKER_FRAMES` in `src/lib/todos/notes.ts`, the frame drawings in CSS and `frame.tsx`, messages in en/es/ar, and the frame tests.
