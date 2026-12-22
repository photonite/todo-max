# Design

## Context

See proposal.md for why. Access to a card is decided in the database: `private.owns_todo`, `private.is_recipient` (direct invitation, or board access through the card's lineage). Every table about a card checks those in row-level security, and the form-save routes under `src/app/api/form-saves/` call mutations in `src/lib/todos/`. Activity is shared by everyone on a card, so it cannot hold something only some of them may see.

## Goals / Non-Goals

**Goals:**
- A link is visible to exactly those who can see both cards, enforced in the database, not the client.
- Cross-board links with no new access concept.

**Non-Goals:**
- Blocking, ordering or typed links. Notifications, activity entries, search by link. Cleaning up links when access changes, since visibility already tracks it.

## Decisions

**One row per link, stored as an ordered pair.** `card_links(a_id, b_id, kind)` with `check (a_id < b_id)`, primary key `(a_id, b_id)`, both ids referencing `todos` with `on delete cascade`. Sorting the pair in the insert path makes the link symmetric and the primary key makes "at most one" true by construction. Alternative: two rows per link (one per direction). Rejected: removing and counting have to keep two rows in step.

**`kind` column, always "related".** A check restricts it to `'related'` now. Adding "blocks" later is a check change and a direction rule, not a data migration. Directed kinds would then need to give up the `a_id < b_id` ordering for their own column, which is a later problem.

**Row-level security checks both ends.** Select and delete require access to both `a_id` and `b_id` using the existing owner/recipient helper; insert requires the same plus `a_id <> b_id`. Because it is the same helper used for cards, gaining or losing access to a card shows or hides its links with no extra code, and a person who sees one end gets zero rows, so no count leaks.

**Insert through a function.** A `security definer` function `link_cards(p_a, p_b)` sorts the pair, checks access to both, does nothing if the link exists, and returns nothing about a card the caller cannot see. Plain insert is not granted. Alternative: client sorts and inserts under RLS. Rejected: the sorting rule would live in the client and a direct caller could use it as a probe for whether a card exists, since a policy failure is distinguishable from a primary-key conflict.

**Listing returns titles only for cards the caller can see.** A function `get_card_links(p_card)` returns the other end's id, title and kind for each link whose both ends the caller can see. It is not a view, so the title never comes through a table the caller can read directly.

**UI on the card screen.** A links section below the description with the existing combobox pattern for adding (searching visible cards by title) and the shared icon-button for removing. Saves use the tracked form-save flow, like attachments, so they show a saving state and a failure.

## Risks / Trade-offs

- [A link outlives one person's access, so a card can hold links nobody on a given side sees] → Harmless; they reappear if access returns, and they are deleted with the card.
- [Searching all visible cards by title could be slow for people on many boards] → Reuse the existing search query and its limit; no new index until it is measured.
- [Two people link the same pair at once] → The primary key and "do nothing if it exists" make it one link.

## Migration Plan

One additive migration: table, policies, two functions. Rollback is dropping them; no existing data changes.
