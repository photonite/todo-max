# Design

## Context

Who is on a todo and who manages it are already defined for nested todos (`private.people_on`, `private.manages_todo`). Activity rows drive live refresh. The app already talks to Google from the browser for contact search (`src/lib/google-contacts/client.ts`), with tokens held in memory only. Comments already classify Google file links by URL.

## Goals / Non-Goals

**Goals:** one stored shape for both ways of attaching; everything testable without Google.

**Non-Goals:** any server-side call to Google or to an attached address.

## Decisions

### A table of name and URL, written through functions

`todo_attachments (id, todo_id cascade, added_by, name, url, created_at)`, selectable under RLS by people on the todo. Writes only through `add_attachment` and `remove_attachment`, security definer, which lock the todo row and check access, the scheme and the limit. A Drive pick calls the same function as a paste.

*Alternative: a new kind of row in `todo_entries`.* Entries are a timeline of things said; attachments are current state with their own removal rule.

### The kind is derived, not stored

Doc, Sheet, Slides, Drive or link comes from the URL at render time, sharing the classifier comments use.

### Live updates ride on activity

Both functions write an activity row in the same transaction, which clients already subscribe to. The table stays out of the Realtime publication, which also keeps its DELETE events from being broadcast without RLS.

### Removal scrubs the name

The `attached` activity row holds the name and the attachment id. `remove_attachment` nulls the name on that row, like deleting a comment clears its earlier text. The `detached` row never holds a name.

### Notification without the name

`add_attachment` notifies everyone in `people_on` except the caller through the existing `private.notify`, with no email. The text is "Sam attached a file to “trip to Rome”": notifications outlive what they describe, so leaving the name out keeps removal a complete erase.

### Picker

Loaded on demand in the browser, with a GIS token for `drive.file`. Configured by `NEXT_PUBLIC_GOOGLE_PICKER_API_KEY` and `NEXT_PUBLIC_GOOGLE_APP_ID` (the project number) next to the existing client id; all three must be set for the option to render.

*Alternative: `drive.readonly` and our own file list.* A restricted scope that needs a security assessment, for a worse UI.

## Risks / Trade-offs

- [People on the todo may not be able to open the file] → Said before attaching. Permissions are not managed.
- [A file name can itself be sensitive] → Said before attaching; removal erases it from activity.
- [The picker API key is public] → It must be restricted to the app's origins and to the Picker API; in the setup steps.
- [The picker can't be exercised in automated tests] → Browser tests stub the Google scripts; one manual run against real Google.

## Migration Plan

One additive migration, applied to the local database after a backup. Rollback is reverting the code; the table can stay.
