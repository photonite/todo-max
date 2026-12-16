# Design

## Context

See proposal.md for motivation. Relevant current state:

- `src/app/page.tsx` loads todos with all their nested data in one query and renders a `TodoItem` per todo, which owns every mode (view, edit, people, delete, leave).
- `cacheComponents` is on: request-dependent code sits inside `<Suspense>`, and Next keeps recently visited routes mounted but hidden with `Activity` (see `node_modules/next/dist/docs/app/guides/preserving-ui-state.md`), so open dialogs and form state survive navigation unless reset.
- Live updates are a `router.refresh()` triggered by Realtime events.
- `safeReturnPath` accepts only share paths, and `requireUser()` redirects to `/login` without recording where the visitor was going.
- `notifications.todo_id` exists and is set to null when the todo is deleted. `claim_due_emails` does not return it.

## Goals / Non-Goals

**Goals:**
- One URL per todo, working for in-app navigation, direct loads and email links, on both layouts.
- Leave a place on the todo screen where comments can be added later without moving anything.

**Non-Goals:**
- Visual design beyond what the layout needs: colors, typography and motion belong to `polish-ui`. Use the existing tokens.
- Changing any permission, RLS policy or server action's authorization.
- Paginating or lazy-loading the list.

## Decisions

### The list lives in a layout; `/t/[id]` renders the todo screen into it
A route group holds a layout that renders the header and list. `/` renders nothing in the detail slot and `/t/[id]` renders the todo screen. CSS decides the presentation: a column beside the list when wide, a fixed full-viewport layer above it when narrow. The list is never unmounted or `display: none` while a todo is open, which gives scroll preservation on mobile for free.

*Alternatives:* parallel plus intercepting routes give a modal on soft navigation and a page on direct load, but that is two presentations to build and test for the same screen. Two unrelated pages relying on `Activity` to restore the list would not give the desktop panel.

### The row and the screen are separate components over the same `Todo` view model
`todo-item.tsx` splits into a row (completion control plus a link) and a todo screen. `toTodo` stays the single mapping from a database row. The todo screen loads its todo by id under the viewer's session; no row, or an id that is not a UUID, renders "not available". RLS already makes deleted, unknown and not-yours indistinguishable, so no extra check is added that could tell them apart.

After a `router.refresh()` that finds no row, the same branch renders, which covers being removed while viewing. Deleting or leaving oneself navigates to `/` as part of the action so the user does not see "not available" for their own action.

### Sheets are native `<dialog>` elements
`showModal()` provides focus trapping, Escape and inertness of the page behind it, so no dialog library is needed. One shared sheet component is used for new todo and invitations, anchored to the bottom when narrow and centered when wide. It closes itself in a layout-effect cleanup so a route hidden by `Activity` does not come back with a sheet open.

### Overdue is decided in the browser
"Today" depends on the viewer's timezone, which the server does not know. The date is rendered plain on the server and marked overdue after hydration. Comparing on the server in UTC would mark todos overdue hours early or late.

### Signed-out todo links are caught in `proxy.ts`
The proxy already resolves the user. For a signed-out request to `/t/<uuid>` it redirects to `/login?next=<path>`, and the login page passes `next`, after validation, to the existing return-path cookie. `safeReturnPath` gains one more exact pattern, `/t/<uuid>`; it stays an allowlist. Doing this in `requireUser()` was rejected because the layout's and the page's calls race and neither reliably knows the path.

### Email links need the todo id from the claim function
A migration drops and recreates `claim_due_emails` with `todo_id` added to its result, keeping its body, grants (service role only) and drop rules as they are. `renderEmail` builds `${APP_URL}/t/${todo_id}`. A claimed row always has a todo id, because rows with a null one are dropped before being returned.

## Risks / Trade-offs

- [A todo URL contains the todo's id] → The id grants nothing by itself; reading still requires being the owner or a current member. Share tokens remain only in `/s/` URLs.
- [Live refresh re-renders the layout while someone is typing in the edit form or a sheet] → The edit form already freezes its base version on open; tasks include verifying a draft survives a refresh in both places.
- [The full-viewport layer on mobile leaves the list in the accessibility tree behind it] → Make the list `inert` while the layer covers it.
- [Recreating a `security definer` function can silently widen its grants] → Database test asserts `anon` and `authenticated` still cannot execute it.

## Migration Plan

Test the migration on a throwaway stack, then back up the local database and apply it. Rolling back is recreating the previous function; no data is touched.
