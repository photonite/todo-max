import { beforeEach, describe, expect, test, vi } from "vitest";

type State = { user: { id: string } | null; writes: string[]; boards: { id: string; name: string }[]; failOn?: string };
const state: State = { user: { id: "sam" }, writes: [], boards: [] };

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
/** A client that records every write. Reads answer from `state`. */
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => {
    let n = 0;
    const write = (what: string) => {
      state.writes.push(what);
      return state.failOn === what ? { data: null, error: new Error("boom") } : { data: `${what}-${++n}`, error: null };
    };
    const reads = (table: string) => (table === "boards" ? state.boards : null);
    const read = (table: string) => {
      const chain: Record<string, unknown> = {
        select: () => chain, order: () => chain, maybeSingle: () => Promise.resolve({ data: null, error: null }), eq: () => chain,
        insert: () => { state.writes.push(`insert ${table}`); return chain; },
        upsert: () => { state.writes.push(`upsert ${table}`); return chain; },
        single: () => Promise.resolve({ data: { id: "new-board" }, error: null }),
        delete: () => { state.writes.push(`delete ${table}`); return chain; },
        update: () => { state.writes.push(`update ${table}`); return chain; },
        then: (resolve: (v: unknown) => unknown) => resolve({ data: reads(table) ?? [{ id: "x" }], error: null }),
      };
      return chain;
    };
    return {
      auth: { getUser: async () => (state.user ? { data: { user: state.user }, error: null } : { data: { user: null }, error: new Error("none") }) },
      from: read,
      rpc: async (name: string) => write(name),
    };
  },
}));

import { serveImport } from "./serve";

const file = (over: Record<string, unknown> = {}) => JSON.stringify({
  version: 1, exportedAt: "2026-02-01T00:00:00Z", scope: "card",
  cards: [{ id: "a", kind: "todo", title: "trip to Rome", description: null, status: "open", createdAt: "x", comments: [{ author: "Lena", body: "hi" }], cards: [{ id: "b", kind: "todo", title: "book flights", description: null, status: "done", createdAt: "x", cards: [] }] }],
  ...over,
});
const post = (body: string, query = "", headers: Record<string, string> = {}) =>
  serveImport(new Request(`http://localhost/api/import${query}`, { method: "POST", body, headers: { "content-type": "application/json", ...headers } }));

beforeEach(() => { state.user = { id: "sam" }; state.writes = []; state.boards = []; state.failOn = undefined; });

describe("POST /api/import", () => {
  test("signed out is refused and nothing is written", async () => {
    state.user = null;
    expect((await post(file())).status).toBe(401);
    expect(state.writes).toEqual([]);
  });

  test("a request from another site is refused", async () => {
    expect((await post(file(), "", { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect(state.writes).toEqual([]);
  });

  test("anything but JSON is refused, as a form from another site could send it", async () => {
    expect((await post(file(), "", { "content-type": "text/plain" })).status).toBe(415);
    expect(state.writes).toEqual([]);
  });

  test("a body over the limit is refused without being read to the end", async () => {
    expect((await post("x".repeat(9 * 1024 * 1024))).status).toBe(413);
    expect(state.writes).toEqual([]);
  });

  test("a file that is wrong is a 400 with why, and nothing is written", async () => {
    for (const body of ["nope", JSON.stringify({ a: 1 }), file({ version: 9 })]) {
      const response = await post(body);
      expect(response.status).toBe(400);
      expect(await response.json()).toHaveProperty("key");
    }
    expect(state.writes).toEqual([]);
  });

  test("a preview says what the file holds and writes nothing", async () => {
    const response = await post(file(), "?preview=1");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ summary: { cards: 2, subcards: 1, boards: 0, leftOut: ["comments"] } });
    expect(state.writes).toEqual([]);
  });

  test("a confirmed card file is made in Unsorted and says where to go", async () => {
    const response = await post(file());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ where: "/b/unsorted" });
    expect(state.writes).toEqual(["create_personal_card", "place_todo", "add_subtask", "set_todo_status"]);
  });

  test("a card file asked to go to a board is made there, not in Unsorted", async () => {
    const board = "22222222-2222-4222-8222-222222222222";
    const response = await post(file(), `?board=${board}`);
    expect(await response.json()).toEqual({ where: `/b/${board}` });
    expect(state.writes).toEqual(["create_personal_card", "add_subtask", "set_todo_status"]);
    state.writes = [];
    expect(await (await post(file(), "?board=focus")).json()).toEqual({ where: "/" });
    expect(state.writes).toEqual(["create_personal_card", "add_subtask", "set_todo_status"]);
    expect((await post(file(), "?board=nonsense")).status).toBe(400);
  });

  test("a file of everything makes every board and goes to the default board", async () => {
    const board = (name: string) => ({ name, color: "blue", sort: "newest", surface: "dots", tint: "natural" });
    const everything = file({ scope: "all", boards: [{ board: board("Home"), cards: [] }, { board: board("Work"), cards: [] }] });
    const response = await post(everything);
    expect(await response.json()).toEqual({ where: "/" });
    expect(state.writes.filter((w) => w === "insert boards")).toHaveLength(2);
  });

  test("boards that would pass the most allowed are refused in a preview, counting the ones in the file", async () => {
    state.boards = Array.from({ length: 10 }, (_, i) => ({ id: `b${i}`, name: `Board ${i}` }));
    const board = (name: string) => ({ name, color: "blue", sort: "newest", surface: "dots", tint: "natural" });
    const body = file({ scope: "all", boards: [{ board: board("A"), cards: [] }, { board: board("B"), cards: [] }] });
    expect((await post(body, "?preview=1")).status).toBe(409);
  });

  test("a failed write is a 500 and what was made is deleted", async () => {
    state.failOn = "set_todo_status";
    const response = await post(file());
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "failed" });
    expect(state.writes).toContain("delete todos");
  });

  test("a board file at the most boards is refused, in a preview as well", async () => {
    state.boards = Array.from({ length: 11 }, (_, i) => ({ id: `b${i}`, name: `Board ${i}` }));
    const body = file({ scope: "board", board: { name: "Home", color: "blue", sort: "newest", surface: "dots", tint: "natural" } });
    for (const query of ["", "?preview=1"]) expect((await post(body, query)).status).toBe(409);
    expect(state.writes).toEqual([]);
  });
});
