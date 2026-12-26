# Design

## Context

See proposal.md for why. The constraints that shape the approach:

- Every header menu (sort, notifications, account) is a native `popover="auto"` element with the `.menu` class. In `src/app/styles/controls.css` it hangs under its button on a wide screen and becomes a sheet at the bottom below 640px, with a backdrop. A press outside closes it and is swallowed.
- The header row is in `src/app/(app)/board-list.tsx`. The tools are `SearchBox`, `SelectToggle`, `SortMenu`, `NotificationsBell` and `AccountMenu`. While searching, `data-searching-hide` and `data-searching-hide-phone` hide parts of the row.
- `BoardPeople` (`src/components/board/board-name.tsx`) draws the people tags above the cards. Its tags and the add-people tag dispatch the `SHARE` event, which opens the sharing tab of the board's panel.
- Notes are dragged with dnd-kit. In `src/components/board/bricks.tsx` the `TouchSensor` starts a drag after a 350ms hold with 8px tolerance. A hold with no movement does nothing today: the note is picked up and put back.
- Select mode lives in `useBoardSelection()` (`start`, `stop`, `selecting`). Shift-click and Cmd-click already start it with one note selected, so there is already a way to start it with a given note.

## Goals / Non-Goals

**Goals:**

- One "more" menu built from the same popover and `.menu` sheet as the other header menus, so it looks, opens and closes the same way.
- The existing sort, notifications and sharing panels are reused as they are. The menu only opens them.
- Long-press to select without breaking drag-to-reorder.

**Non-Goals:**

- The wide-screen header does not change.
- The account menu does not change.
- No new sheet or menu component.
- Showing the board's people anywhere other than the "more" menu and the sharing tab on a phone.

## Decisions

### 1. Phone vs wide screen is decided in CSS, at the same 640px breakpoint

The "more" button and its menu are rendered always, and hidden from `sm:` up. The select toggle, the sort button and the bell button are hidden below `sm:`, the same way `data-searching-hide-phone` already hides parts of the row. Only the trigger buttons are hidden. The sort, notifications and account popovers stay mounted, so the rows of the "more" menu can open them.

*Alternative:* a `useMediaQuery` hook that renders one header or the other. Rejected: it renders the wrong header on the server and makes it jump on first paint, and the CSS already decides phone vs wide this way.

### 2. Rows close the menu, then open the existing popovers

The Sort row hides the "more" menu and calls `showPopover()` on `sort-menu`; the Notifications row does the same with `notifications-menu`. A `popoverTarget` on a button inside the open menu would make the new popover a child of it, so the "more" sheet would stay open under the sort sheet; closing it first makes the sort sheet replace it. Select notes calls `start()` (or `stop()` while selecting) and then hides the menu. People dispatches the existing `SHARE` event with the board's id and hides the menu.

The sort popover positions itself from its own button (`place` in `sort-menu.tsx`) only on a wide screen, where the row is never shown, so opening it from the row needs no change to `place`.

*Alternative:* nest the sort choices inside the "more" menu as a second level. Rejected: a menu inside a menu, and a copy of the sort choices to keep in step.

### 3. Back button and Escape come from the platform

An `auto` popover closes on Escape and on a close request, which on Android includes the back gesture. No `history` entry is pushed. On iOS there is no back button, and swiping back leaves the page as it does today for the other menus.

### 4. The unread mark is the same count the bell already reads

The "more" button takes the unread count `board-list.tsx` already passes to `NotificationsBell`, and draws a dot while it is above zero. Its `aria-label` includes the count. The Notifications row shows the number. When the list is opened from the row, the existing read-on-open behaviour sets the count to zero and the dot goes away.

### 5. Long press: one touch-hold detector beside the drag sensor

A small detector on the note list (pointer events, touch only, outside select mode) uses the same 350ms hold and 8px tolerance as the drag's `TouchSensor`:

- The finger moves past 8px: the detector lets go, and the gesture is the page's (a scroll) or the drag's, as today.
- The finger stays still for 350ms: the note lifts (`data-held`: a shadow, a small scale unless motion is reduced, and `navigator.vibrate(10)` where it exists).
- The finger then lifts without moving: select mode starts with that note selected (`start(id)`, as Shift-click does), and the click that follows is swallowed, so the note does not open and its buttons do not act. The browser's own long-press menu is suppressed while a note is held.

Where dragging is on, the drag also starts at 350ms; lifting without moving ends it with the order unchanged, so nothing is saved.

*Alternative:* turn a drag that ends where it started into "select". Rejected: dnd-kit is off with a filter on, on Unsorted and in select mode, so a second detector would be needed there anyway; one detector behaves the same everywhere.

*Alternative:* a longer hold (about 500ms) for select than for drag. Rejected: the person can't tell which one they are waiting for.

### 6. The same gesture where notes are not dragged

Because the detector does not depend on the drag sensor, a board with a filter on, Unsorted, or any sort gets the same long press.

### 7. The shared mark and the hidden people tags

`BoardPeople` gets `max-sm:hidden`. The board name gets a small people glyph after it, shown only when the board is shared, `aria-hidden`, since the name's label already says the board is shared (`sharedBoardName`). The People row reuses `Avatar` for up to three photos, owner first, and the number of people from the same `boardPeople` list `board-list.tsx` already builds.

## Risks / Trade-offs

- [A hold on a pin or done button selects instead of acting] → A tap still acts as before. Only a still hold selects, and the follow-up click is swallowed. Covered by a scenario in the `card-selection` delta.
- [A still hold while trying to scroll starts select mode] → The 8px tolerance means a scroll moves before 350ms and is not a hold. To be tried on a real phone.
- [People on a phone no longer see who is on a shared board at a glance] → Each note still shows its people, membership notifications report new arrivals, and the People row is one tap away.
- [Hiding trigger buttons with CSS leaves them in the tab order] → `display: none` removes them from the tab order and the accessibility tree.
- [The sort popover is placed from its button, which is hidden on a phone] → On a phone the sheet ignores the position, and `place` runs only from the wide-screen button.
- [Back gesture support for popovers differs between browsers] → Chrome on Android closes `auto` popovers on back. Elsewhere, tapping outside and Escape still work. To be checked on a phone.

## Migration Plan

No data. It ships with the app. Rolling back the commit brings the old header back.
