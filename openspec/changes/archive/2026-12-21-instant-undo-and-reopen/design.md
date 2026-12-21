# Design

- Store `saving` and `landed` as `Map<string, "done" | "reopen">` in `CompletionProvider`, deriving `crossing` and `reopening` sets.
- Track pending send-delay timers (`timers`), in-flight `"done"` saves (`inFlight`), and queued undos (`undone`) by todo id so Undo works seamlessly at any stage.
- Run `router.refresh()` inside `useTransition` for both `"done"` and reopen/undo saves (`refresh: false` on `useBackgroundSave`).
