import { describe, expect, test } from "vitest";
import { assertSmallEnough, ExportTooLarge, loadDetails, loadTodos, MAX_CARDS } from "./load";

type Call = { table: string; ids?: string[]; deleted?: boolean };

/** A client that answers a table with fixed rows, as the database does: a page at a time, never more than `cap` rows to a request. */
function client(answers: Record<string, unknown>, calls: Call[] = [], fail?: string, cap = 1000) {
  const query = (table: string) => {
    const call: Call = { table };
    calls.push(call);
    let window: [number, number] | null = null;
    const done = () => {
      if (table === fail) return Promise.resolve({ data: null, error: new Error("boom") });
      const data = answers[table];
      return Promise.resolve({ data: Array.isArray(data) && window ? data.slice(window[0], Math.min(window[1] + 1, window[0] + cap)) : data, error: null });
    };
    const chain = {
      in: (_column: string, ids: string[]) => { call.ids = ids; return chain; },
      is: () => { call.deleted = false; return chain; },
      order: () => chain,
      range: (from: number, to: number) => { window = [from, to]; return chain; },
      then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) => done().then(resolve, reject),
    };
    return chain;
  };
  return { from: (table: string) => ({ select: () => query(table) }), rpc: (name: string) => query(name) } as never;
}

describe("loadTodos", () => {
  test("reads the cards, the overview and the profiles through the session", async () => {
    const calls: Call[] = [];
    const todos = await loadTodos(client({
      todos: [{ id: "a", owner_id: "sam", kind: "todo", title: "A", color: "yellow", paper: "plain", description: null, description_version: 0, due_date: null, status: "open", created_at: "2026-01-01T00:00:00Z", todo_pins: [], todo_members: [], todo_invites: [], todo_links: [], todo_assignees: [] }],
      todo_overview: [{ todo_id: "a", parent_id: null, people: ["sam"], manages: true, board_people: [] }],
      profiles: [{ id: "sam", display_name: "Sam", avatar_url: null }],
    }, calls), "sam");
    expect(todos.map((t) => [t.id, t.owner.name])).toEqual([["a", "Sam"]]);
    expect([...new Set(calls.map((c) => c.table))].sort()).toEqual(["profiles", "todo_overview", "todos"]);
  });

  test("a person with more cards than one answer holds gets all of them", async () => {
    const row = (i: number) => ({ id: `c${String(i).padStart(4, "0")}`, owner_id: "sam", kind: "todo", title: `Card ${i}`, color: "yellow", paper: "plain", description: null, description_version: 0, due_date: null, status: "open", created_at: "2026-01-01T00:00:00Z", todo_pins: [], todo_members: [], todo_invites: [], todo_links: [], todo_assignees: [] });
    const rows = Array.from({ length: 1700 }, (_, i) => row(i));
    const todos = await loadTodos(client({
      todos: rows,
      todo_overview: rows.map((r) => ({ todo_id: r.id, parent_id: null, people: ["sam"], manages: true, board_people: [] })),
      profiles: [{ id: "sam", display_name: "Sam", avatar_url: null }],
    }), "sam");
    expect(todos).toHaveLength(1700);
    expect(todos[1699].title).toBe("Card 1699");
  });

  test("a failed read is an error, not an empty file", async () => {
    await expect(loadTodos(client({ todos: [], todo_overview: [], profiles: [] }, [], "profiles"), "sam")).rejects.toThrow();
  });
});

describe("loadDetails", () => {
  const ids = Array.from({ length: 250 }, (_, i) => `card-${i}`);

  test("asks in chunks and only for what was chosen", async () => {
    const calls: Call[] = [];
    const found = await loadDetails(client({ todo_entries: [{ todo_id: "card-1", id: 1, body: "hi" }], todo_activity: [] }, calls), ids, { comments: true, activity: false });
    expect(new Set(calls.map((c) => c.table))).toEqual(new Set(["todo_entries"]));
    expect([...new Set(calls.map((c) => c.ids?.length))]).toEqual([100, 50]);
    // Deleted comments are never asked for.
    expect(calls.every((c) => c.deleted === false)).toBe(true);
    expect(found.comments.get("card-1")).toHaveLength(3);
    expect(found.activity.size).toBe(0);
  });

  test("asks who each invitation was to, only for the cards that have one", async () => {
    const calls: Call[] = [];
    const activity = [{ todo_id: "card-1", id: 1, kind: "invited", invite_id: "inv-1" }, { todo_id: "card-2", id: 2, kind: "created", invite_id: null }];
    const found = await loadDetails(client({ todo_activity: activity, get_activity_invitees: [{ invite_id: "inv-1", display_name: "Ana" }] }, calls), ids, { comments: false, activity: true });
    expect(calls.filter((c) => c.table === "get_activity_invitees")).toHaveLength(1);
    expect(found.invitees.get("inv-1")).toBe("Ana");
  });

  test("asks for nothing when nothing was chosen", async () => {
    const calls: Call[] = [];
    await loadDetails(client({}, calls), ids, { comments: false, activity: false });
    expect(calls).toEqual([]);
  });
});

describe("the ceiling", () => {
  test("refuses a board that is too large rather than cutting it short", () => {
    expect(() => assertSmallEnough(Array.from({ length: MAX_CARDS }, String))).not.toThrow();
    expect(() => assertSmallEnough(Array.from({ length: MAX_CARDS + 1 }, String))).toThrow(ExportTooLarge);
  });
});
