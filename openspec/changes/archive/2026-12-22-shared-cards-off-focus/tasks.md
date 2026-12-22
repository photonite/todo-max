# Tasks

## 1. Placements: Focus and several boards

- [x] 1.1 Add a migration that creates `todo_focus` with the same policies as `todo_boards` and changes the primary key of `todo_boards` to `(user_id, todo_id, board_id)`; verify the existing placement tests still pass
- [x] 1.2 In the same migration write Focus rows for every card a person owns or is a direct member of that has no `todo_boards` row, except an owner's card made on a shared board, and none for subtasks; verify with a migration test on a seeded owner, direct member, board-only member, and added-later and made-there cards
- [x] 1.3 Add one helper that lists the boards a card is on (null for Focus, empty for Unsorted) from both tables, with subtasks following their parent; verify with unit tests for Unsorted, Focus, one board, several boards, and a parent the person cannot see

## 2. Everything that places a card

- [x] 2.1 Make `create_personal_card` write a Focus row for a card made on Focus, and creating while Unsorted is open count as Focus; verify with a database test and a unit test
- [x] 2.2 Replace the move mutation with placing (add or remove one placement) and moving (remove from the board in view, add the target, in one call; from Unsorted only add); verify with tests that a card on two boards keeps the other, and that taking off the last puts it in Unsorted
- [x] 2.3 Add a `delete_board` function that adds Focus rows for the caller's cards whose only board was the deleted one, use it from the delete mutation, and verify with a database test that those cards are on Focus, not in Unsorted, and a card also on another board stays there
- [x] 2.4 Verify with database tests that a card made on a shared board, a direct share, and a card whose placement is gone have no placement

## 3. Reading the placements

- [x] 3.1 Use the helper in the board page so a board shows every card placed on it, Focus shows only Focus cards, and verify with component tests including a card on two boards, a card made on a shared board and a direct share
- [x] 3.2 Use it in the panel looks, search and the card page, and verify with tests that an Unsorted card is still found by search and opens from a link
- [x] 3.3 Make the card's board menu a choice of boards (put on, take off) including Unsorted-as-none, and verify with component tests (dragging onto a board is not in the app, so it is untouched)

## 4. The Unsorted view

- [x] 4.1 Add Unsorted last in the panel, shown only while it has cards, with a fixed look, no pencil or delete, and not counted in the 12-board limit; verify with component tests including a person at the limit
- [x] 4.2 Add `/b/unsorted`, falling back to the default board when empty, and the number key; verify with a route test and a keyboard test
- [x] 4.3 Add the name to every language file and verify the message keys match across locales

## 5. Leaving a shared board with a choice

- [x] 5.1 Replace `leave_board` with a function that takes the choice (keep, unsorted, focus, board, delete) and an optional board, runs under the board lock, and is idempotent; verify with database tests for each choice, a retry, and a failure leaving membership and cards unchanged
- [x] 5.2 Support a new personal board for it (made by a save just before) with the existing name and limit rules, and verify the 12-board limit and a duplicate name are refused without leaving the board
- [x] 5.3 Update the leave route and mutation to send the choice and keep the uncertain-outcome response, and verify with a route test
- [x] 5.4 Show the dialog with the count of the person's own cards, the five options, board choice and new-board name, the second confirmation for delete, and no choice when there are no cards; verify with component tests and an end-to-end test of leaving and keeping cards in Unsorted

## 6. Deleting a shared board with a choice

- [x] 6.1 Change `delete_shared_board` to take the choice (unsorted, focus, board, delete) and apply it to the caller's own cards before deleting; verify with database tests that other people's cards survive, an admin who is not the owner deletes only their own, and a failure leaves everything unchanged
- [x] 6.2 Update the delete route and mutation, and the dialog with count, options and second confirmation; verify with component tests and an end-to-end test of deleting with each choice

## 7. Integration

- [x] 7.1 Update `form-operations` if the uncertain outcome of leaving or deleting with a choice needs new wording, and verify the loading and failure messages against its scenarios
- [x] 7.2 Run the targeted suites for boards, search, leaving and deleting, then one full run before committing, and verify they pass
- [x] 7.3 Confirm the plan against the code with `openspec validate shared-cards-off-focus --strict`

## Workflow follow-up

- Sync the delta into the main `boards` spec and archive the change once it is merged.
