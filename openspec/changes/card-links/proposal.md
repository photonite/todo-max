# Proposal

## Why

Cards only relate up and down: a card holds other cards. Two cards that belong together but are not parent and child, such as a trip todo and a visa note on another board, cannot point at each other. People work around it by copying titles into descriptions.

## What Changes

- A person can link one card to another card, of any kind, on the same board or on a different one. A link is a plain "related" link: it has no direction, no blocking and no type shown.
- A card shows its links as a small list, each with the linked card's title and kind. Selecting one opens that card. A link can be removed from either end.
- A link is only offered, and only shown, to someone who can see both cards. Someone who can see only one end sees no trace of it.
- Deleting a card removes its links.
- Out of scope: blocking or ordering links, link types, links in shared activity, notifications, search by link, links to cards nobody on a card's side can see.

## Capabilities

### New Capabilities
- `card-links`: symmetric related links between two cards, who can make, see and remove them, and what happens when a card goes away.

### Modified Capabilities

None. No existing requirement changes.

## Impact

- Database: a new links table with row-level security that checks access to both cards, plus a `kind` column fixed to "related" so other kinds can be added later without a migration of data.
- Card screen: a links section with add and remove, using icons with a tooltip and aria-label.
- Localization: new strings in every supported language.
- No change to sharing, assignment, comments, activity or notifications.
