import { describe, expect, it } from "vitest";
import { afterDeparture, boardHref, boardOf, buildBoards, buildPlacements, onBoard, UNSORTED, type Placements, buildSharedBoards, clipName, isBoardId, isSurface, nameLength, nextColor, SURFACES, todoHref, validateBoardName } from "./boards";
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

describe("onBoard", () => {
  const on = (id: string, placed: Placements, board: string | null) => onBoard(todos.get(id)!, todos, placed, board);
  it("is in Unsorted when a todo has no placement", () => {
    expect(on("a", new Map(), UNSORTED)).toBe(true);
    expect(on("a", new Map(), null)).toBe(false);
  });
  it("is on Focus only when it was put there", () => {
    const placed = buildPlacements([], [{ todo_id: "a" }]);
    expect(on("a", placed, null)).toBe(true);
    expect(on("a", placed, UNSORTED)).toBe(false);
    expect(on("a", placed, "home")).toBe(false);
  });
  it("can be on several boards at once", () => {
    const placed = buildPlacements([{ todo_id: "a", board_id: "home" }, { todo_id: "a", board_id: "work" }], [{ todo_id: "a" }]);
    expect([null, "home", "work"].every((b) => on("a", placed, b))).toBe(true);
    expect(on("a", placed, UNSORTED)).toBe(false);
  });
  it("puts a subtask, however deep, where its parent is", () => {
    const placed = buildPlacements([{ todo_id: "a", board_id: "home" }, { todo_id: "c", board_id: "work" }], []);
    expect(on("c", placed, "home")).toBe(true);
    expect(on("c", placed, "work")).toBe(false);
    expect(on("c", new Map(), UNSORTED)).toBe(true);
  });
  it("places a todo whose parent is not visible on its own", () => {
    expect(on("x", buildPlacements([{ todo_id: "x", board_id: "work" }], []), "work")).toBe(true);
    expect(on("x", new Map(), UNSORTED)).toBe(true);
  });
});

describe("boards", () => {
  it("uses each viewer's sort for a board shared with them", () => {
    const shared = [{ id: "a", owner_id: "owner", name: "Team", color: "blue", surface: "cork", surface_tint: "rose" }];
    expect(buildSharedBoards(shared, [{ board_id: "a", sort: "custom" }])[0]).toMatchObject({ sort: "custom", isShared: true, guest: true });
    expect(buildSharedBoards(shared, [])[0].sort).toBe("newest");
  });
  it("links the default board to the main address", () => {
    expect(boardHref(null)).toBe("/");
    expect(boardHref("abc")).toBe("/b/abc");
  });
  it("keeps shared-board context when opening cards and pinned subtasks", () => {
    expect(todoHref("a", "team")).toBe("/t/a?board=team");
    expect(todoHref("b", "team", true)).toBe("/t/b?board=team&from=board");
    expect(todoHref("b", null, true)).toBe("/t/b?from=board");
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

describe("surfaces", () => {
  it("knows the thirteen backdrops, dots first", () => {
    expect(SURFACES[0]).toBe("dots");
    expect(SURFACES).toHaveLength(13);
    expect(SURFACES.every(isSurface)).toBe(true);
    expect(isSurface("marble")).toBe(false);
    expect(isSurface(undefined)).toBe(false);
  });
  it("puts every board on dots until it is given another", () => {
    const boards = buildBoards(null, [{ id: "a", name: "Home", color: "blue", sort: "title", surface: "cork" }, { id: "b", name: "Work", color: "green", sort: "bogus" }], "Focus");
    expect(boards.map((b) => [b.id, b.name, b.surface, b.sort])).toEqual([[null, "Focus", "dots", "newest"], ["a", "Home", "cork", "title"], ["b", "Work", "dots", "newest"]]);
  });
  it("has a tint, natural unless chosen", () => {
    const boards = buildBoards({ default_surface_tint: "indigo" }, [{ id: "a", name: "Home", color: "blue", sort: "title", surface_tint: "rose" }, { id: "b", name: "Work", color: "green", sort: "title", surface_tint: "bogus" }], "Focus");
    expect(boards.map((b) => b.tint)).toEqual(["indigo", "rose", "natural"]);
  });
  it("keeps the default board's own name, color and surface", () => {
    const [first] = buildBoards({ default_name: "Today", default_color: "pink", default_surface: "chalkboard", sort: "custom" }, [], "Focus");
    expect(first).toEqual({ id: null, name: "Today", color: "pink", sort: "custom", surface: "chalkboard", tint: "natural" });
  });
});

describe("names with emoji", () => {
  const t = (key: string) => key;
  it("counts by character, as the database does, so a plain emoji is one", () => {
    expect(nameLength("😀")).toBe(1);
    expect(nameLength("😀".repeat(40))).toBe(40);
    expect(validateBoardName("😀".repeat(40), [], t)).toEqual({ ok: true, value: "😀".repeat(40) });
    expect(validateBoardName("😀".repeat(41), [], t)).toEqual({ ok: false, error: "boardNameTooLong" });
  });
  it("cuts a name without splitting an emoji", () => {
    expect(clipName("😀".repeat(45))).toBe("😀".repeat(40));
    expect(clipName("Trip 🏕️")).toBe("Trip 🏕️");
  });
});

describe("afterDeparture", () => {
  it("goes to where the cards went", () => {
    expect(afterDeparture("keep", null)).toBe("/b/unsorted");
    expect(afterDeparture("unsorted", null)).toBe("/b/unsorted");
    expect(afterDeparture("board", "b1")).toBe("/b/b1");
    expect(afterDeparture("focus", null)).toBe("/");
    expect(afterDeparture("delete", null)).toBe("/");
    expect(afterDeparture(null, null)).toBe("/");
  });
});
