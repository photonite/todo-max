## 1. Non-blocking note and board saves

- [x] 1.1 Extract shared mutations (`arrangeBoardsMutation`, `moveTodoToBoardMutation`, `addBoardCardMutation`, `removeBoardCardMutation`) and add `/api/form-saves/` routes
- [x] 1.2 Add tracked-save client helpers (`todo-screen-client`, `board-order-client`, `board-delete-client`, `sendDepartureDestination`) and unit tests
- [x] 1.3 Switch `TodoScreen` and `BoardFlags` actions to `useBackgroundSave`, removing `useTrackedTransition`

## 2. Board switching and loading polish

- [x] 2.1 Replace manual DOM mutations and `<ViewTransition>` portal injection with declarative `BoardSurface` and `BoardBody`
- [x] 2.2 Track switches by target `href`, pass full `SwitchTarget` metadata (`id`, `shared`, `editable`, `colors`, `count`, `people`), guard modifier/non-left clicks, and remove leaked `trackNavigation()`
- [x] 2.3 Crossfade surfaces (including back to `dots` + `natural`), remove double delay on `NotesSkeleton`, and reserve `BoardPeople` space for shared boards
- [x] 2.4 Add `FETCH_MIN_MS` dwell time and fade-in/out on `load-chip`, and scope trailing `::after` lines away from `.bricks`

## 3. Paper-note confirmations

- [x] 3.1 Add `ConfirmNote` sticky-note dialog and replace all 10 leave-without-saving / leave-while-saving dialogs
- [x] 3.2 Update unit tests (`account-transition-form.test.tsx`, `board-switch.test.tsx`) and verify `npm test`, `npm run lint`, and `npx tsc --noEmit`
