# Proposal

## Why

While data loads, the board shows only the words "Loading..." with no title, no controls and no layout, because the header is inside the part that waits. A todo opening and the invitation page do the same. It feels broken on a slow connection, and the page jumps when the content arrives.

## What Changes

- The board's loading state shows the real header (title, with dimmed placeholders where the pad, filters, notifications and account will be) and a set of placeholder sticky notes in the board's grid.
- A todo opening shows a placeholder of its full-screen note.
- The invitation page shows a placeholder note.
- Placeholders are paper-styled in the app's note colors, pulse softly, and do not move under reduced motion.

## Capabilities

### New Capabilities
- `loading-states`: what people see while the board, a todo or an invitation is loading.

### Modified Capabilities

## Impact

- `src/app/(app)/layout.tsx`, `src/app/(app)/t/[id]/page.tsx`, `src/app/s/[token]/page.tsx`: fallbacks.
- New skeleton components and one CSS animation. No data, database or API changes.
