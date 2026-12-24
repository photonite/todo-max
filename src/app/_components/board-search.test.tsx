import { expect, test } from "vitest";
import { piecesOf, searchFor } from "./board-search";

test("what was typed on one board is not another board's", () => {
  const saved = { board: "trip", text: "tent" };
  expect(searchFor(saved, "trip")).toBe("tent");
  expect(searchFor(saved, "default")).toBe("");
  expect(searchFor(null, "trip")).toBe("");
});

test("a match is marked in each piece of text it runs over", () => {
  // "Buy **gas** now" drawn as three text nodes.
  expect(piecesOf(["Buy ", "gas", " now"], "gas")).toEqual([[1, 0, 3]]);
  expect(piecesOf(["Tent", "s"], "tents")).toEqual([[0, 0, 4], [1, 0, 1]]);
  expect(piecesOf(["Tent"], "")).toEqual([]);
});
