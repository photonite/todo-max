# Design

## Context

First loads are covered by Suspense skeletons. Navigations and `router.refresh()` happen in about two dozen places with no shared signal. Saves already have a chip (`compact-save-status`) driven by `OperationOwner`.

## Decisions

- **One counter.** A `FetchActivityProvider` keeps a count of in-flight own-action fetches. A hook `useTracked()` returns `navigate(href)` and `refresh()` that wrap `router.push`/`refresh` in `startTransition`, count while `isPending` and clear when it ends or throws. Existing calls move to the hook; `<Link>` clicks are covered by a `useLinkStatus` child in the shared link or by one delegated click listener that marks navigation pending until pathname or search params change.
- **Own actions only.** `refreshSoon` (used by `live-refresh` and the bell catch-up) keeps calling the raw router, so background updates never count.
- **400ms rule.** The same delay and "stay until done" behaviour as the save chip, implemented once and shared.
- **Chip.** `OperationStatus` reads both sources. The loading indicator is its own smaller note (ruled lines, lifting corner, no count) beside the saving note, never replacing it. Reduced motion: static note and a pulsing dot.
- **Local dimming.** The provider exposes `loading` (after the delay). `timeline.tsx` and the comments list add `data-loading` and `aria-busy` on their container; CSS dims them to ~0.55 and shows two or three skeleton bars below. The board list does the same for the notes grid. Content is never removed or reflowed.

## Risks

- A navigation that never changes the URL (same page) must still clear the pending state: clear on transition end, not on URL change alone.
- Dimming the board on every save-triggered refresh could feel heavy; the 400ms rule keeps quick ones invisible.
