import { beforeEach, describe, expect, test, vi } from "vitest";
import type { TodoRow } from "@/lib/todos/view";

type State = { user: { id: string } | null; todos: TodoRow[]; overview: unknown[]; fail?: string; reads: string[]; rpcs: string[] };
const state: State = { user: { id: "sam" }, todos: [], overview: [], reads: [], rpcs: [] };

/** A client that can only read: a table has `select` and nothing else, so a write is a TypeError and the request fails. */
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => {
    const answers = (table: string): unknown => ({
      todos: state.todos, profiles: [{ id: "sam", display_name: "Sam", avatar_url: null }], todo_entries: [{ todo_id: state.todos[0]?.id, id: 1, author_id: "sam", author_name: "Sam", body: "hello", created_at: "2026-02-01T00:00:00Z", edited_at: null, deleted_at: null }],
      todo_activity: [], boards: [], todo_boards: [], todo_focus: state.todos.map((t) => ({ todo_id: t.id })), board_cards: [], board_member_sorts: [], todo_positions: [], board_preferences: null,
    })[table] ?? [];
    const rpcAnswers: Record<string, unknown> = { todo_overview: state.overview, get_shared_boards: [] };
    const result = (data: unknown, name: string) => {
      let window: [number, number] | null = null;
      const done = () => Promise.resolve(name === state.fail ? { data: null, error: new Error("boom") } : { data: Array.isArray(data) && window ? data.slice(window[0], Math.min(window[1] + 1, window[0] + 1000)) : data, error: null });
      const chain: Record<string, unknown> = {
        in: () => chain, is: () => chain, order: () => chain, maybeSingle: () => chain,
        range: (from: number, to: number) => { window = [from, to]; return chain; },
        then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) => done().then(resolve, reject),
      };
      return chain;
    };
    return {
      auth: { getUser: async () => (state.user ? { data: { user: state.user }, error: null } : { data: { user: null }, error: new Error("none") }) },
      from: (table: string) => { state.reads.push(table); return { select: () => result(table === "board_preferences" ? null : answers(table), table) }; },
      rpc: (name: string) => { state.rpcs.push(name); return result(rpcAnswers[name], name); },
    };
  },
}));

import { serveExport } from "./serve";

const TRIP = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BOARD = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const row = (id: string, over: Partial<TodoRow> = {}): TodoRow => ({
  id, owner_id: "sam", kind: "todo", title: id, color: "yellow", paper: "plain", description: null, description_version: 0, due_date: null,
  status: "open", created_at: "2026-01-01T00:00:00Z", todo_pins: [], todo_members: [], todo_invites: [], todo_links: [], todo_assignees: [], ...over,
});
const get = (path: string, headers: Record<string, string> = {}) => new Request(`https://app.test${path}`, { headers });
const card = (id = TRIP, query = "") => serveExport(get(`/api/export/card/${id}${query}`), "card", id);
const board = (id: string, query = "", headers: Record<string, string> = {}) => serveExport(get(`/api/export/board/${id}${query}`, headers), "board", id);

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  Object.assign(state, {
    user: { id: "sam" }, fail: undefined, reads: [], rpcs: [],
    todos: [row(TRIP, { title: "Trip to Rome" })],
    overview: [{ todo_id: TRIP, parent_id: null, people: ["sam"], manages: true, board_people: [] }],
  });
});

describe("export routes", () => {
  test("a card comes back as a JSON attachment, never cached", async () => {
    const res = await card();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Content-Disposition")).toMatch(/^attachment; filename="Trip to Rome-\d{4}-\d{2}-\d{2}\.json"; filename\*=UTF-8''/);
    expect(JSON.parse(await res.text())).toMatchObject({ version: 1, scope: "card", cards: [{ id: TRIP, title: "Trip to Rome" }] });
  });

  test("Markdown comes back as text, with the choices applied and the language of the person", async () => {
    const res = await serveExport(get(`/api/export/card/${TRIP}?format=markdown`, { cookie: "locale=es" }), "card", TRIP);
    expect(res.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
    expect(res.headers.get("Content-Disposition")).toContain(".md");
    const text = await res.text();
    expect(text).toContain("Exportado el");
    expect(text).toContain("**Comentarios**");
    expect(text).toContain("hello");
    expect(await (await card(TRIP, "?format=markdown&comments=0")).text()).not.toContain("hello");
  });

  test("a card opened from a board is still exported when that board shares nothing with the person", async () => {
    const res = await card(TRIP, `?board=${BOARD}`);
    expect(res.status).toBe(200);
    expect(JSON.parse(await res.text()).cards[0]).toMatchObject({ id: TRIP, arrangement: { pinned: false } });
  });

  test("a board is made of its cards, and the default board is asked for as default", async () => {
    const res = await board("default");
    expect(res.status).toBe(200);
    expect(JSON.parse(await res.text())).toMatchObject({ scope: "board", board: { id: null }, cards: [{ id: TRIP }] });
  });

  test("signed out: 401, and nothing is read", async () => {
    state.user = null;
    expect((await card()).status).toBe(401);
    expect(state.reads).toEqual([]);
  });

  test("a bad id or a bad choice: 400", async () => {
    expect((await card("nope")).status).toBe(400);
    expect((await board("nope")).status).toBe(400);
    expect((await card(TRIP, "?format=pdf")).status).toBe(400);
    expect((await card(TRIP, "?format=markdown&arrangement=1")).status).toBe(400);
  });

  test("a page on another site cannot start one", async () => {
    expect((await board("default", "", { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await board("default", "", { "sec-fetch-site": "same-origin" })).status).toBe(200);
  });

  test("a card the person can no longer see: 404, and no file", async () => {
    state.todos = [];
    state.overview = [];
    const res = await card();
    expect(res.status).toBe(404);
    expect(await res.text()).not.toContain("Trip");
  });

  test("a board that is not theirs, and Unsorted: 404", async () => {
    expect((await board(BOARD)).status).toBe(404);
    expect((await board("unsorted")).status).toBe(404);
  });

  test("too large: 413, not a shorter file", async () => {
    state.todos = Array.from({ length: 2001 }, (_, i) => row(`c${i}`));
    state.overview = state.todos.map((t) => ({ todo_id: t.id, parent_id: null, people: ["sam"], manages: true, board_people: [] }));
    const res = await board("default");
    expect(res.status).toBe(413);
    expect(await res.text()).not.toContain("c0");
  });

  test("a read that fails: 500 and no part of a file", async () => {
    state.fail = "profiles";
    const res = await card();
    expect(res.status).toBe(500);
    expect(res.headers.get("Content-Disposition")).toBeNull();
  });
});

describe("exporting changes nothing", () => {
  test("only reads: no table is written, and the only functions called are the two that read", async () => {
    for (const make of [() => card(), () => card(TRIP, "?format=markdown&activity=1"), () => board("default")]) expect((await make()).status).toBe(200);
    // A write would have thrown, as the client has `select` and nothing else.
    expect(new Set(state.rpcs)).toEqual(new Set(["todo_overview", "get_shared_boards"]));
    const readable = ["todos", "profiles", "todo_entries", "todo_activity", "boards", "todo_boards", "todo_focus", "board_cards", "board_member_sorts", "todo_positions", "board_preferences"];
    expect(state.reads.filter((t) => !readable.includes(t))).toEqual([]);
  });
});
