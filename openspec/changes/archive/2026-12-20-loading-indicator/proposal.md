# Proposal

## Why

Skeletons cover only the first load of a page. When a person taps a link to a page that is already on screen or cached, or the app refreshes data after something they did, the old screen sits frozen and unchanged until the server answers. A note's activity and comments simply change with no sign they were being fetched. On a slow connection it looks like a dead click.

## What Changes

- While the app is fetching because of something the person did (navigating, or the refresh after a save), a loading state of the same sticky-note indicator used for saves shows at the bottom-left, only after 400ms.
- Where the data lands, existing content dims in place and a few soft ruled-line bars show that more is coming: a note's activity and comments, and the board's notes.
- Only the person's own actions trigger this. Background updates from other people stay silent.
- If a save and a load are both in progress, the indicator shows the save count.
- Reduced motion: no animation, a pulsing dot instead.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `loading-states`: adds loading feedback for navigation and refreshes, not only first loads.

## Impact

A small client context that counts in-flight fetches, a helper through which the app's own `router.push` and `router.refresh` calls pass, `operation-status.tsx` (shared chip), `todo-screen.tsx` and `timeline.tsx` (activity, comments), the board list, CSS, and a message label in en/es/ar. No database or API changes.
