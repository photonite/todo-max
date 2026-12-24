import { describe, expect, test } from "vitest";
import { toProfiles, toTodos, type OverviewRow, type TodoRow } from "@/lib/todos/view";
import { pickAll, pickBoard, type BoardRows } from "./board";

const SHARED = "11111111-1111-4111-8111-111111111111";
const MINE = "22222222-2222-4222-8222-222222222222";
const profiles = toProfiles([{ id: "sam", display_name: "Sam", avatar_url: null }, { id: "lena", display_name: "Lena", avatar_url: null }]);
const row = (id: string, over: Partial<TodoRow> = {}): TodoRow => ({
  id, owner_id: "sam", kind: "todo", title: id, color: "yellow", paper: "plain", description: null, description_version: 0, due_date: null,
  status: "open", created_at: "2026-01-01T00:00:00Z", todo_pins: [], todo_members: [], todo_invites: [], todo_links: [], todo_assignees: [], ...over,
});
const link = (todo_id: string, parent_id: string | null = null): OverviewRow => ({ todo_id, parent_id, people: ["sam"], manages: true, board_people: [] });

const todos = toTodos(
  [
    row("older", { created_at: "2026-01-01T00:00:00Z" }),
    row("newer", { created_at: "2026-02-01T00:00:00Z" }),
    row("pinned", { created_at: "2025-12-01T00:00:00Z", todo_pins: [{ user_id: "sam" }] }),
    row("done", { status: "done", created_at: "2026-03-01T00:00:00Z" }),
    row("inner", { created_at: "2026-02-02T00:00:00Z" }),
    row("project", { created_at: "2026-02-03T00:00:00Z" }),
    row("elsewhere", { created_at: "2026-02-04T00:00:00Z" }),
    row("lenas", { owner_id: "lena", created_at: "2026-02-05T00:00:00Z" }),
    row("hidden-from-board", { created_at: "2026-02-06T00:00:00Z" }),
  ],
  [link("older"), link("newer"), link("pinned"), link("done"), link("inner", "project"), link("project"), link("elsewhere"), link("lenas"), link("hidden-from-board")],
  "sam", profiles,
);

const rows = (over: Partial<BoardRows> = {}): BoardRows => ({
  preference: { sort: "newest" },
  boards: [{ id: MINE, name: "Home", color: "blue", sort: "newest" }],
  placed: [{ todo_id: "elsewhere", board_id: MINE }, { todo_id: "project", board_id: MINE }],
  focus: ["older", "newer", "pinned", "done", "hidden-from-board"].map((todo_id) => ({ todo_id })),
  sharedBoards: [{ id: SHARED, owner_id: "lena", name: "Trip", color: "pink", surface: "dots", surface_tint: "natural", share_order: false, share_styling: false }],
  sharedCards: [{ todo_id: "lenas", board_id: SHARED, shared_pinned: false, shared_position: null, shared_frame: null, shared_size: null }],
  sharedSorts: [], positions: [], ...over,
});

const ids = (picked: ReturnType<typeof pickBoard>) => picked?.roots.map((t) => t.id);

describe("pickBoard", () => {
  test("the default board holds what is on Focus, pinned first, then newest, done last", () => {
    expect(ids(pickBoard(todos, rows(), null, "Focus", true))).toEqual(["pinned", "hidden-from-board", "newer", "older", "done"]);
  });

  test("a board holds its own cards, and a card inside another goes with it", () => {
    const picked = pickBoard(todos, rows(), MINE, "Focus", true)!;
    expect(picked.board).toMatchObject({ id: MINE, name: "Home", color: "blue" });
    expect(ids(picked)).toEqual(["elsewhere", "project"]);
    expect(picked.todos.some((t) => t.id === "inner")).toBe(true);
  });

  test("a board shared with the person holds the cards on it, and leaving out other people's cards leaves out theirs", () => {
    expect(ids(pickBoard(todos, rows(), SHARED, "Focus", true))).toEqual(["lenas"]);
    expect(ids(pickBoard(todos, rows(), SHARED, "Focus", false))).toEqual([]);
    expect(ids(pickBoard(todos, rows(), null, "Focus", false))).toContain("older");
  });

  test("without the cards of others, a card of the person's inside one of theirs stands in its place", () => {
    const nested = toTodos(
      [row("outer", { owner_id: "lena" }), row("mine-in-theirs", { created_at: "2026-02-02T00:00:00Z" })],
      [{ ...link("outer"), people: ["lena", "sam"] }, link("mine-in-theirs", "outer")],
      "sam", profiles,
    );
    const onShared = rows({ placed: [], focus: [], sharedCards: [{ todo_id: "outer", board_id: SHARED, shared_pinned: false, shared_position: null, shared_frame: null, shared_size: null }] });
    expect(ids(pickBoard(nested, onShared, SHARED, "Focus", false))).toEqual(["mine-in-theirs"]);
    expect(ids(pickBoard(nested, onShared, SHARED, "Focus", true))).toEqual(["outer"]);
  });

  test("a board that is not the person's, and Unsorted, are not boards to export", () => {
    expect(pickBoard(todos, rows(), "33333333-3333-4333-8333-333333333333", "Focus", true)).toBeNull();
    expect(pickBoard(todos, rows(), "unsorted", "Focus", true)).toBeNull();
  });

  test("the board's own sort and custom order are kept", () => {
    const custom = rows({ boards: [{ id: MINE, name: "Home", color: "blue", sort: "custom" }], placed: [{ todo_id: "elsewhere", board_id: MINE }, { todo_id: "older", board_id: MINE }], positions: [{ todo_id: "elsewhere", position: 1 }, { todo_id: "older", position: 2 }] });
    const picked = pickBoard(todos, custom, MINE, "Focus", true)!;
    expect(ids(picked)).toEqual(["elsewhere", "older"]);
    expect(picked.positions.get("older")).toBe(2);
  });

  test("members who keep a board's order together get the board's pins", () => {
    const together = rows({
      sharedBoards: [{ id: SHARED, owner_id: "lena", name: "Trip", color: "pink", surface: "dots", surface_tint: "natural", share_order: true, share_styling: false }],
      sharedCards: [
        { todo_id: "lenas", board_id: SHARED, shared_pinned: false, shared_position: 1, shared_frame: null, shared_size: null },
        { todo_id: "older", board_id: SHARED, shared_pinned: true, shared_position: 2, shared_frame: null, shared_size: null },
      ],
    });
    const picked = pickBoard(todos, together, SHARED, "Focus", true)!;
    expect(ids(picked)).toEqual(["older", "lenas"]);
    expect(picked.todos.find((t) => t.id === "older")?.pinned).toBe(true);
  });
});

describe("pickAll", () => {
  test("holds the default board, each board and the shared ones, and what is in Unsorted last", () => {
    const picked = pickAll(todos, rows({ placed: [{ todo_id: "elsewhere", board_id: MINE }], focus: [{ todo_id: "older" }] }), "Focus", true);
    expect(picked.boards.map((b) => b.board.name)).toEqual(["Focus", "Home", "Trip"]);
    expect(ids(picked.boards[0])).toEqual(["older"]);
    expect(ids(picked.boards[1])).toEqual(["elsewhere"]);
    expect(picked.unsorted.board.id).toBe("unsorted");
    expect(ids(picked.unsorted)).toEqual(expect.arrayContaining(["newer", "done"]));
    expect(ids(picked.unsorted)).not.toContain("older");
  });

  test("Unsorted keeps the order the person chose for it", () => {
    const base = rows();
    const picked = pickAll(todos, { ...base, preference: { ...base.preference, unsorted_sort: "oldest" } }, "Focus", true);
    expect(picked.unsorted.board.sort).toBe("oldest");
    expect(pickAll(todos, base, "Focus", true).unsorted.board.sort).toBe("newest");
  });
});
