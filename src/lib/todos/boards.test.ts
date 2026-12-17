import { describe, expect, it } from "vitest";
import { boardHref, boardOf, isBoardId, nextColor, validateBoardName } from "./boards";
import { COLORS } from "./notes";

const t = (key: string) => key;
const todos = new Map([
  ["a", { id: "a", parentId: null }],
  ["b", { id: "b", parentId: "a" }],
  ["c", { id: "c", parentId: "b" }],
  ["x", { id: "x", parentId: "gone" }],
]);

describe("boardOf", () => {
  it("is the default board when nothing is placed", () => {
    expect(boardOf(todos.get("a")!, todos, new Map())).toBeNull();
  });
  it("is the board a todo was placed on", () => {
    expect(boardOf(todos.get("a")!, todos, new Map([["a", "home"]]))).toBe("home");
  });
  it("puts a subtask, however deep, on its parent's board", () => {
    const placed = new Map([["a", "home"], ["c", "work"]]);
    expect(boardOf(todos.get("b")!, todos, placed)).toBe("home");
    expect(boardOf(todos.get("c")!, todos, placed)).toBe("home");
  });
  it("places a todo whose parent is not visible on its own", () => {
    expect(boardOf(todos.get("x")!, todos, new Map([["x", "work"]]))).toBe("work");
    expect(boardOf(todos.get("x")!, todos, new Map())).toBeNull();
  });
  it("does not hang on a loop", () => {
    const loop = new Map([["p", { id: "p", parentId: "q" }], ["q", { id: "q", parentId: "p" }]]);
    expect(boardOf(loop.get("p")!, loop, new Map())).toBeNull();
  });
});

describe("boards", () => {
  it("links the default board to the main address", () => {
    expect(boardHref(null)).toBe("/");
    expect(boardHref("abc")).toBe("/b/abc");
  });
  it("accepts only ids that are uuids", () => {
    expect(isBoardId("20000000-0000-0000-0000-0000000000a1")).toBe(true);
    expect(isBoardId("home")).toBe(false);
    expect(isBoardId(undefined)).toBe(false);
  });
  it("picks a color that is not used while one is left", () => {
    for (let i = 0; i < 30; i++) expect(nextColor(COLORS.slice(0, 5))).toBe(COLORS[5]);
    expect(COLORS).toContain(nextColor(COLORS));
  });
  it("checks names", () => {
    expect(validateBoardName("  Home ", ["Work"], t)).toEqual({ ok: true, value: "Home" });
    expect(validateBoardName("   ", [], t)).toEqual({ ok: false, error: "boardNameRequired" });
    expect(validateBoardName("x".repeat(41), [], t)).toEqual({ ok: false, error: "boardNameTooLong" });
    expect(validateBoardName("home", [" Home"], t)).toEqual({ ok: false, error: "boardNameTaken" });
  });
});
