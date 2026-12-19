## 1. Hook

- [x] 1.1 Add `useFitTitle(ref, text, floor)` that measures the longest word with a canvas and sets the font size, reruns on resize and after fonts load
- [x] 1.2 Unit test the measuring: fits, shrinks to fit, stops at the floor, empty title, Arabic

## 2. Use it

- [x] 2.1 Use it for the title on the board note ([todo-row.tsx](src/app/_components/todo-row.tsx)), for all note sizes
- [x] 2.2 Use it for the open note's title and the search result tile
- [x] 2.3 Make the comment field fill the note on a narrow screen and keep its placeholder on one line

## 3. Check

- [x] 3.1 Check at 375px and 320px with a long word, a normal sentence, an address and Arabic: no mid-word break unless at the floor, no sideways scroll
- [x] 3.2 Check the desktop board is unchanged
- [x] 3.3 Update `docs/features.md`
