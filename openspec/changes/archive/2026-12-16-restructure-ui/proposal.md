# Proposal

## Why

Each todo card is both the list row and the whole todo: description, status, sharing, history and four or five buttons, repeated for every todo. On a phone about one todo fits on screen, and there is no room left for comments, which are planned next.

## What Changes

- The list becomes compact rows. The only things done from a row are ticking it done or reopening it, and opening it.
- Each todo gets its own screen at its own URL, holding its description, status, Start, pin, editing, people, history, and delete or leave.
- On wide screens the todo screen opens as a panel beside the list; on small screens it covers the list, and going back keeps the list where it was.
- New todos are created from a `+` button that opens a sheet, replacing the form that is always open above the list. Invitations and the invite link move into a sheet opened from the todo's People section.
- Done todos move into a collapsed "Done (n)" section at the bottom of the list.
- Overdue due dates are marked.
- A notification opens the todo it is about, both from the notification list and from its email. Signing in from a todo link returns to that todo.
- A todo URL the viewer cannot read, including one they are removed from while looking at it, shows a "not available" screen.
- The signed-in address and Sign out move into an account menu.

Out of scope, planned as a separate `polish-ui` change: accent color and font, avatars, light/dark/system switch, animations, tooltips, helper text, footer and privacy page. Also out of scope: comments, swipe gestures, testing on a physical phone.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `todos`: list layout and Done section, the todo screen, creating from a sheet, overdue marking, small and wide screen behavior.
- `todo-sharing`: live updates cover a todo screen that is open when access ends.
- `notifications`: notifications and notification emails link to their todo.
- `user-auth`: sign-in started from a todo URL returns to that URL.

## Impact

- `src/app/`: new list layout and `/t/[id]` route; `todo-item.tsx` splits into a row and a todo screen; `people-panel.tsx`, `todo-form.tsx` and `notifications-bell.tsx` change; `proxy.ts` and `lib/sharing/return-path.ts` handle todo URLs.
- `lib/notifications/`: email body links to the todo.
- Database: one migration, replacing `claim_due_emails` so it also returns the todo id. No table, policy or data changes.
- No new dependencies.
