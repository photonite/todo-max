# Tasks

## 1. People shown on a todo

- [x] 1.1 Add a migration with `private.people_shown_on(todo)` (`people_on` plus the owner and active members of every board holding the todo or one above it), and switch `todo_overview()` and `assign_todo` to it, leaving `people_on` and every notification path alone; verify with a pgTAP test that a board member is in the overview and assignable, a non-member is not, and a direct member who is also on the board appears once
- [x] 1.2 Cover the list's edges in the same test file: moved off the board or to a personal board, on two shared boards, a subtask of a card on the board, and that `people_on` and notification recipients are unchanged; verify the file passes with `npm run test:db`

## 2. Assignments follow the list

- [x] 2.1 Make `settle_departure` compare against `people_shown_on`, and add cleanup when a `board_cards` row is deleted or changes board and when a `board_members` row ends, for the todo and its subtasks; verify with pgTAP that Ana's assignment is cleared on leaving, on removal and on moving off, and kept when she is also a direct member or on another shared board
- [x] 2.2 Check that moving a card between two shared boards in one statement does not clear an assignee who is on both, and that moving it back does not restore a cleared one; verify with pgTAP

## 3. The people list on the card

- [x] 3.1 Return `board_people` from `todo_overview()`, keep it as `boardPeople` in `view.ts`, and label those people "from the board" in the people panel (en, es, ar) with no remove control and the owner's controls unchanged; verify with a `view.test.ts` case and a pgTAP assertion
- [x] 3.2 Add an e2e on a shared board: a member sees every board member among a card's people, the owner has no remove control for them, moving the card off the board leaves its direct members, and assigning a board member works and is cleared when they leave; verify the spec passes, and that notes show people but offer no assigning

## 4. Concurrency, refresh and names (from review)

- [x] 4.1 Take the todo lock in both cleanup triggers, in id order; verify with two real sessions that a still-uncommitted assignment is cleared and that without the lock it survives
- [x] 4.2 Signal everyone shown on the affected cards when board membership or a card's placement changes; verify with pgTAP that a collaborator outside the board gets a signal and no notification
- [x] 4.3 Let anyone shown on a card read the profiles of the others shown on it, without seeing the board; verify with pgTAP that fails with the old `is_connected` and passes now, and that an unrelated person still cannot

## 5. Docs and specs

- [x] 5.1 Update `docs/features.md` where it describes who is on a card or board access; verify the text matches the delta specs
- [x] 5.2 Run `openspec validate board-members-on-card --strict`, `npx tsc --noEmit` and `npm test`, and lint the files this change touches; verify all pass (the repo-wide lint errors on `main` are fixed separately in PR #12)
