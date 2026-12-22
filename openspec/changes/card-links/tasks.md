# Tasks

## 1. Database

- [ ] 1.1 Add a migration with `card_links` (ordered pair, `kind` fixed to related, cascade on both cards), row-level security that needs access to both cards for select and delete, and no direct insert; verify the migration applies and a pgTAP test shows one-end access sees no rows
- [ ] 1.2 Add `link_cards(p_a, p_b)` and `get_card_links(p_card)`; verify pgTAP tests for the same link made from either end giving one row, linking to itself refusing, a card the caller cannot see refusing without revealing it, and titles returned only when both ends are visible
- [ ] 1.3 Add pgTAP tests for access changing: sharing "visa" makes the link appear for the new person, removing them hides it, and deleting a card removes its links; verify they pass

## 2. Mutations and routes

- [ ] 2.1 Add `link` and `unlink` mutations in `src/lib/todos/` and form-save routes under `src/app/api/form-saves/`; verify unit tests for the duplicate, itself and failure cases
- [ ] 2.2 Return a card's links in the card read, and refresh them when a link changes; verify a test that a card with no visible links returns an empty list

## 3. Card screen

- [ ] 3.1 Add the links section with the add control (search visible cards by title, excluding itself and already linked) and the remove control as icons with tooltip and accessible name; verify with e2e for linking across boards and removing from the other end
- [ ] 3.2 Show saving and failure on the links through the tracked save flow, leaving the list as it was on failure; verify with an e2e for a failed add
- [ ] 3.3 Add the strings in every locale; verify the locale key checks pass

## 4. Integration

- [ ] 4.1 Add one e2e where Sam, who sees only one end, sees no link until "visa" is shared with him; verify it passes
- [ ] 4.2 Run `openspec validate card-links --strict`, then the full test run once before committing; verify both pass
