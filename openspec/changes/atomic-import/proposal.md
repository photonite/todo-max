# Proposal

## Why

An import is made by about four database calls per card, one after another: some 2,000 for a file of 500 cards. If one fails, the server deletes what it already made. If the request is stopped instead, at its 300-second limit or because the server dies, nothing deletes anything. Part of the import stays, though the import spec says a failure part-way must not leave any of it behind. A retry then adds duplicates on top.

## What Changes

- A new database function makes a whole import in one transaction: its boards, cards, cards inside cards, attachments and statuses. It calls the functions the app already writes with, as the person, so their access and every rule of the database still apply. It either makes all of it or none of it.
- The server sends the checked plan to that function in one call, in place of the chain of writes. Checking the file stays in TypeScript, as it is.
- The deletes that undo a failed import go: a failure leaves nothing to undo. "May be incomplete" becomes "may have been made": when the answer is lost after the database finished, the import is whole or not there at all, and the person is asked to look before trying again.
- Unchanged: the preview, the 500-card limit, the file checks, the board limit, the new boards' names ("Work (2)"), and where the cards go.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `import`: a new requirement, "All of an import or none of it", covers a request stopped part-way and a large file. In "A bad file creates nothing", "Failure part-way" no longer says the cards made are removed: none is ever kept.

## Impact

- `supabase/migrations/`: a new migration with the function `import_plan`, and pgTAP tests beside the others.
- `src/lib/import/write.ts` and `supabase-writer.ts`: the step-by-step `Writer` is replaced by one call; `uniqueName` stays.
- `src/lib/import/serve.ts`, `client.ts`, `import-panel.tsx` and the messages: "incomplete" becomes "unknown outcome", with new wording in en, es and ar.
- The unit tests of `write.ts`, and `e2e/import.spec.ts`.
