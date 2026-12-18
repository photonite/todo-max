# Proposal

## Why

While building shared boards, several behaviours were decided and built that no spec states: how a shared board's panel and people are shown, that every member sees the same cards, and how pinning, new notes and scrolling behave. Without them in the specs, they can regress unnoticed.

## What Changes

- A board's panel has an info tab and a sharing tab, with owner and admin controls.
- People on a shared board are shown as tags: the owner, admins and the viewer are told apart.
- Every member sees the same cards at the same sizes, so their order never differs between people.
- A board opens at its top when switched to.
- Pinning or unpinning for everyone on a shared board is recorded in the card's activity.
- The new-note form offers a size, and a new note on a shared board with shared styling keeps its frame and size for everyone.
- Notes scrolling under the fixed header are blurred there.

## Capabilities

### New Capabilities

### Modified Capabilities
- `boards`: the board panel, the people shown on a shared board, identical cards for every member, opening at the top.
- `activity`: shared pinning is recorded.
- `note-size`: a size can be chosen while creating a note.
- `todo-frames`: a new note on a shared board with shared styling starts with its frame and size for everyone.
- `appearance`: notes are blurred where they scroll under the header.

## Impact

Describes behaviour already built in the `share-boards` change; no new code is needed.
