import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

import { CardChoicePicker, choiceReady, startingChoice } from "./card-choice";

const boards = [{ id: "home", name: "Home" }];
const render = (choice: "keep" | "board" | "delete", list = boards, canCreate = false, board?: string) =>
  renderToStaticMarkup(<CardChoicePicker value={{ ...startingChoice(choice, list, canCreate), choice, ...(board && { board }) }} onChange={() => {}} count={3} boards={list} canCreate={canCreate} options={["keep", "focus", "board", "delete"]} />);

test("offers each choice, and leaves out taking the cards to a board when there is none", () => {
  const html = render("keep");
  for (const option of ["keep", "focus", "board", "delete"]) expect(html).toContain(`card-choice-${option}`);
  expect(render("keep", []).includes("card-choice-board")).toBe(false);
});

test("asks for the board only when taking the cards to one", () => {
  expect(render("keep").includes("card-choice-pick")).toBe(false);
  expect(render("board")).toContain('data-testid="card-choice-pick"');
});

test("warns about what is deleted with the cards, and only then", () => {
  expect(render("delete")).toContain("card-choice-warning");
  expect(render("focus" as never).includes("card-choice-warning")).toBe(false);
});

test("offers a new board with a name, only when one can be made", () => {
  expect(render("board", boards, true)).toContain('value="new"');
  expect(render("board", boards, false).includes('value="new"')).toBe(false);
  expect(render("board", boards, true, "new")).toContain("card-choice-name");
  expect(render("board", boards, true).includes("card-choice-name")).toBe(false);
  // With no board of their own, taking the cards to a new one is still a choice.
  expect(render("keep", [], true)).toContain("card-choice-board");
});

test("is ready when it has a board to go to, or a name for a new one", () => {
  expect(choiceReady({ choice: "keep", board: "", name: "" })).toBe(true);
  expect(choiceReady({ choice: "board", board: "", name: "" })).toBe(false);
  expect(choiceReady({ choice: "board", board: "home", name: "" })).toBe(true);
  expect(choiceReady({ choice: "board", board: "new", name: "  " })).toBe(false);
  expect(choiceReady({ choice: "board", board: "new", name: "Plans" })).toBe(true);
});

test("starts on the first board, or none", () => {
  expect(startingChoice("unsorted", boards)).toEqual({ choice: "unsorted", board: "home", name: "" });
  expect(startingChoice("keep", [])).toEqual({ choice: "keep", board: "", name: "" });
});
