import { beforeEach, describe, expect, test, vi } from "vitest";

type Rpc = { data: string | null; error: { code: string; message: string } | null; status: number };
type State = { user: { id: string } | null; calls: { name: string; args: unknown }[]; boards: { name: string; color: string; position: number }[]; answer: Rpc };
const made: Rpc = { data: "new-board", error: null, status: 200 };
const state: State = { user: { id: "sam" }, calls: [], boards: [], answer: made };

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
/** A client whose reads answer from `state`, and which records the one call that writes. */
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => {
    const read = (table: string) => {
      const chain: Record<string, unknown> = {
        select: () => chain,
        maybeSingle: () => Promise.resolve({ data: null, error: null }),
        then: (resolve: (v: unknown) => unknown) => resolve({ data: table === "boards" ? state.boards : [], error: null }),
      };
      return chain;
    };
    return {
      auth: { getUser: async () => (state.user ? { data: { user: state.user }, error: null } : { data: { user: null }, error: new Error("none") }) },
      from: read,
      rpc: async (name: string, args: unknown) => { state.calls.push({ name, args }); return state.answer; },
    };
  },
}));
/** The plan the database was asked to make. */
const sent = () => {
  expect(state.calls.map((c) => c.name)).toEqual(["import_plan"]);
  return (state.calls[0].args as { p_plan: { groups: { board: { name: string } | null; place: unknown; cards: { title: string }[] }[] } }).p_plan;
};
const boards = (count: number) => Array.from({ length: count }, (_, i) => ({ name: `Board ${i}`, color: "blue", position: (i + 1) * 1024 }));

import { serveImport } from "./serve";

const file = (over: Record<string, unknown> = {}) => JSON.stringify({
  version: 1, exportedAt: "2026-02-01T00:00:00Z", scope: "card",
  cards: [{ id: "a", kind: "todo", title: "trip to Rome", description: null, status: "open", createdAt: "x", comments: [{ author: "Lena", body: "hi" }], cards: [{ id: "b", kind: "todo", title: "book flights", description: null, status: "done", createdAt: "x", cards: [] }] }],
  ...over,
});
const post = (body: string, query = "", headers: Record<string, string> = {}) =>
  serveImport(new Request(`http://localhost/api/import${query}`, { method: "POST", body, headers: { "content-type": "application/json", ...headers } }));

beforeEach(() => { state.user = { id: "sam" }; state.calls = []; state.boards = []; state.answer = made; });

describe("POST /api/import", () => {
  test("signed out is refused and nothing is written", async () => {
    state.user = null;
    expect((await post(file())).status).toBe(401);
    expect(state.calls).toEqual([]);
  });

  test("a request from another site is refused", async () => {
    expect((await post(file(), "", { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect(state.calls).toEqual([]);
  });

  test("anything but JSON is refused, as a form from another site could send it", async () => {
    expect((await post(file(), "", { "content-type": "text/plain" })).status).toBe(415);
    expect(state.calls).toEqual([]);
  });

  test("a body over the limit is refused without being read to the end", async () => {
    expect((await post("x".repeat(9 * 1024 * 1024))).status).toBe(413);
    expect(state.calls).toEqual([]);
  });

  test("a file that is wrong is a 400 with why, and nothing is written", async () => {
    for (const body of ["nope", JSON.stringify({ a: 1 }), file({ version: 9 })]) {
      const response = await post(body);
      expect(response.status).toBe(400);
      expect(await response.json()).toHaveProperty("key");
    }
    expect(state.calls).toEqual([]);
  });

  test("a preview says what the file holds and writes nothing", async () => {
    const response = await post(file(), "?preview=1");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ summary: { cards: 2, subcards: 1, boards: 0, leftOut: ["comments"] } });
    expect(state.calls).toEqual([]);
  });

  test("a confirmed card file is made in Unsorted, in one call, and says where to go", async () => {
    const response = await post(file());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ where: "/b/unsorted" });
    const { groups } = sent();
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ board: null, place: { kind: "unsorted" }, cards: [{ title: "trip to Rome", cards: [{ title: "book flights", status: "done" }] }] });
  });

  test("a card file asked to go to a board is made there, not in Unsorted", async () => {
    const board = "22222222-2222-4222-8222-222222222222";
    expect(await (await post(file(), `?board=${board}&shared=1`)).json()).toEqual({ where: `/b/${board}` });
    expect(sent().groups[0].place).toEqual({ kind: "board", board, shared: true });
    state.calls = [];
    expect(await (await post(file(), "?board=focus")).json()).toEqual({ where: "/" });
    expect(sent().groups[0].place).toEqual({ kind: "focus" });
    expect((await post(file(), "?board=nonsense")).status).toBe(400);
  });

  test("a file of everything makes every board and goes to the default board", async () => {
    const board = (name: string) => ({ name, color: "blue", sort: "newest", surface: "dots", tint: "natural" });
    const everything = file({ scope: "all", boards: [{ board: board("Home"), cards: [] }, { board: board("Work"), cards: [] }] });
    expect(await (await post(everything)).json()).toEqual({ where: "/" });
    expect(sent().groups.map((g) => g.board?.name ?? null)).toEqual(["Home", "Work", null]);
  });

  test("a board file goes to the board the database made", async () => {
    const body = file({ scope: "board", board: { name: "Home", color: "blue", sort: "newest", surface: "dots", tint: "natural" } });
    state.answer = { data: "33333333-3333-4333-8333-333333333333", error: null, status: 200 };
    expect(await (await post(body)).json()).toEqual({ where: "/b/33333333-3333-4333-8333-333333333333" });
  });

  test("boards that would pass the most allowed are refused in a preview, counting the ones in the file", async () => {
    state.boards = boards(10);
    const board = (name: string) => ({ name, color: "blue", sort: "newest", surface: "dots", tint: "natural" });
    const body = file({ scope: "all", boards: [{ board: board("A"), cards: [] }, { board: board("B"), cards: [] }] });
    expect((await post(body, "?preview=1")).status).toBe(409);
  });

  test("a board file at the most boards is refused, in a preview as well", async () => {
    state.boards = boards(11);
    const body = file({ scope: "board", board: { name: "Home", color: "blue", sort: "newest", surface: "dots", tint: "natural" } });
    for (const query of ["", "?preview=1"]) expect((await post(body, query)).status).toBe(409);
    expect(state.calls).toEqual([]);
  });

  test("the database refusing a board past the limit is too many boards; anything else it refuses is a failure that kept nothing", async () => {
    state.answer = { data: null, error: { code: "23514", message: "too many boards" }, status: 400 };
    expect(await (await post(file())).json()).toEqual({ error: "tooManyBoards" });
    // A check that is not the limit, or a name taken in another tab meanwhile.
    for (const error of [{ code: "23514", message: "violates check constraint" }, { code: "23505", message: "boards_one_name" }]) {
      state.answer = { data: null, error, status: 400 };
      const response = await post(file());
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "failed" });
    }
  });

  test("with no answer from the database, it says it is not known whether the import was made", async () => {
    state.answer = { data: null, error: { code: "", message: "fetch failed" }, status: 0 };
    const response = await post(file());
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "unknown" });
  });
});
