import { describe, expect, test } from "vitest";
import { MAX_BYTES, MAX_CARDS, MAX_DEPTH, parseImport } from "./parse";

const card = (title: string, over: Record<string, unknown> = {}) => ({ id: title, kind: "todo", title, description: null, status: "open", createdAt: "2026-01-01T00:00:00Z", cards: [], ...over });
const file = (cards: unknown[], over: Record<string, unknown> = {}) => JSON.stringify({ version: 1, exportedAt: "2026-02-01T00:00:00Z", scope: "card", cards, ...over });
const board = { id: "b", name: "Home", color: "blue", sort: "oldest", surface: "cork", tint: "sage" };
const bad = (text: string) => { const r = parseImport(text); if (r.ok) throw new Error("expected a refusal"); return r.error; };
const good = (text: string) => { const r = parseImport(text); if (!r.ok) throw new Error(`refused: ${JSON.stringify(r.error)}`); return r; };

describe("reading an export file", () => {
  test("a card file becomes one card with what is inside it", () => {
    const { plan, summary } = good(file([card("trip to Rome", {
      description: "hotels", dueDate: "2026-05-01", arrangement: { color: "pink", paper: "kraft", pinned: false, frame: "tape", size: "large" },
      attachments: [{ name: "Map", url: "https://example.com/map" }],
      cards: [card("hotel ideas", { kind: "note", cards: [] }), card("book flights", { status: "done" })],
    })]));
    expect(plan.scope).toBe("card");
    const [root] = plan.cards;
    expect(root).toMatchObject({ title: "trip to Rome", description: "hotels", dueDate: "2026-05-01", status: "open", attachments: [{ name: "Map", url: "https://example.com/map" }], look: { color: "pink", paper: "kraft", frame: "tape", size: "large" } });
    expect(root.cards.map((c) => [c.title, c.kind, c.status])).toEqual([["hotel ideas", "note", "open"], ["book flights", "todo", "done"]]);
    expect(summary).toEqual({ cards: 3, subcards: 2, boards: 0, leftOut: [] });
  });

  test("a board file becomes a board and its cards", () => {
    const { plan, summary } = good(file([card("a"), card("b"), card("c")], { scope: "board", board }));
    expect(plan.board).toEqual({ name: "Home", color: "blue", sort: "oldest", surface: "cork", tint: "sage" });
    expect(plan.cards).toHaveLength(3);
    expect(summary).toMatchObject({ cards: 3, subcards: 0, boards: 1 });
  });

  test("a sub-card keeps no look of its own, and a note has no status or due date", () => {
    const { plan } = good(file([card("t", { cards: [card("n", { kind: "note", status: "done", dueDate: "2026-01-01", arrangement: { color: "pink", paper: "kraft", pinned: false, frame: "tape", size: "large" } })] })]));
    expect(plan.cards[0].cards[0]).toMatchObject({ status: "open", dueDate: null, look: { frame: null, size: null } });
    expect(plan.cards[0].cards[0].look.color).toBeUndefined();
  });

  test("comments, activity and people are never in what comes out, and the summary says they are left out", () => {
    const text = file([card("t", {
      comments: [{ author: "Lena", body: "secret", at: "x", editedAt: null }],
      activity: [{ kind: "created", actor: "Lena" }],
      people: { owner: { id: "1", name: "Lena" }, members: [], assignees: [{ id: "2", name: "Sam" }], invites: [] },
      arrangement: { color: "pink", paper: "plain", pinned: true, frame: null, size: null, position: 3 },
    })]);
    const { plan, summary } = good(text);
    expect(summary.leftOut).toEqual(["comments", "activity", "people", "arrangement"]);
    const out = JSON.stringify(plan);
    for (const word of ["secret", "Lena", "Sam", "comments", "activity", "people", "pinned", "position"]) expect(out).not.toContain(word);
  });

  test("a file with none of those says nothing is left out", () => {
    expect(good(file([card("t", { comments: [], activity: [], arrangement: { color: "pink", paper: "plain", pinned: false, frame: null, size: null } })])).summary.leftOut).toEqual([]);
  });

  test("a title is trimmed and a description loses its carriage returns", () => {
    const { plan } = good(file([card("  hi  ", { description: "a\r\nb" })]));
    expect(plan.cards[0]).toMatchObject({ title: "hi", description: "a\nb" });
  });
});

describe("refusing a file", () => {
  test("not JSON, not an export, and a file of the wrong shape", () => {
    expect(bad("hello").key).toBe("notJson");
    expect(bad("[]").key).toBe("notExport");
    expect(bad(JSON.stringify({ hello: 1 })).key).toBe("notExport");
    expect(bad(file([card("a"), card("b")])).key).toBe("notExport");
    expect(bad(file([card("a")], { scope: "board" })).key).toBe("notExport");
  });

  test("a newer version", () => {
    expect(bad(file([card("a")], { version: 2 })).key).toBe("newerVersion");
  });

  test("too large, too many, too deep", () => {
    expect(bad(" ".repeat(MAX_BYTES + 1)).key).toBe("tooLarge");
    expect(bad(file(Array.from({ length: MAX_CARDS + 1 }, (_, i) => card(`c${i}`)), { scope: "board", board })).key).toBe("tooMany");
    expect(parseImport(file(Array.from({ length: MAX_CARDS }, (_, i) => card(`c${i}`)), { scope: "board", board })).ok).toBe(true);
    const nest = (n: number): unknown => card(`level ${n}`, { cards: n < MAX_DEPTH + 1 ? [nest(n + 1)] : [] });
    expect(bad(file([nest(1)])).key).toBe("tooDeep");
    const exact = (n: number): unknown => card(`level ${n}`, { cards: n < MAX_DEPTH ? [exact(n + 1)] : [] });
    expect(parseImport(file([exact(1)])).ok).toBe(true);
  });

  test("a link that is not http or https names the card", () => {
    expect(bad(file([card("trip", { attachments: [{ name: "x", url: "javascript:alert(1)" }] })]))).toEqual({ key: "invalid", card: "trip", field: "attachments" });
    expect(bad(file([card("trip", { attachments: [{ name: "x", url: "nope" }] })])).key).toBe("invalid");
  });

  test("a bad color, paper, frame, size, kind, date, title or board setting", () => {
    const arrangement = (over: Record<string, unknown>) => file([card("t", { arrangement: { color: "pink", paper: "plain", pinned: false, frame: null, size: null, ...over } })]);
    expect(bad(arrangement({ color: "neon" })).field).toBe("color");
    expect(bad(arrangement({ paper: "gold" })).field).toBe("paper");
    expect(bad(arrangement({ frame: "bling" })).field).toBe("frame");
    expect(bad(arrangement({ size: "huge" })).field).toBe("size");
    expect(bad(file([card("t", { kind: "event" })])).field).toBe("kind");
    expect(bad(file([card("t", { dueDate: "2026-02-31" })])).field).toBe("dueDate");
    expect(bad(file([card("   ")])).field).toBe("title");
    expect(bad(file([card("x".repeat(201))])).field).toBe("title");
    expect(bad(file([card("t", { status: "finished" })])).field).toBe("status");
    expect(bad(file([card("t")], { scope: "board", board: { ...board, color: "neon" } })).field).toBe("color");
    expect(bad(file([card("t")], { scope: "board", board: { ...board, name: "x".repeat(41) } })).field).toBe("name");
  });

  test("a done todo with a todo inside that is not done", () => {
    expect(bad(file([card("t", { status: "done", cards: [card("p")] })])).key).toBe("unfinishedParts");
    expect(good(file([card("t", { status: "done", cards: [card("p", { status: "done" }), card("n", { kind: "note" })] })])).plan.cards[0].status).toBe("done");
  });

  test("a todo in progress stays so inside another; at the top, and for a status only a shared todo has, it comes in open", () => {
    const { plan } = good(file([card("t", { status: "in_progress", cards: [card("a", { status: "accepted" }), card("b", { status: "in_progress" })] })]));
    expect([plan.cards[0].status, ...plan.cards[0].cards.map((c) => c.status)]).toEqual(["open", "open", "in_progress"]);
    // A todo is not done while one inside it is only started.
    expect(bad(file([card("t", { status: "done", cards: [card("b", { status: "in_progress" })] })])).key).toBe("unfinishedParts");
  });

  test("a file of everything holds each board with its cards, and the cards that were in Unsorted", () => {
    const board = (name: string) => ({ id: name, name, color: "blue", sort: "newest", surface: "dots", tint: "natural" });
    const everything = JSON.stringify({ version: 1, exportedAt: "2026-01-01T00:00:00Z", scope: "all", boards: [{ board: board("Home"), cards: [card("a", { cards: [card("a1")] })] }, { board: board("Work"), cards: [] }], cards: [card("loose")] });
    const { plan, summary } = good(everything);
    expect(plan.scope).toBe("all");
    expect(plan.boards?.map((b) => [b.board.name, b.cards.length])).toEqual([["Home", 1], ["Work", 0]]);
    expect(plan.cards.map((c) => c.title)).toEqual(["loose"]);
    expect(summary).toMatchObject({ cards: 3, subcards: 1, boards: 2 });
  });

  test("a file of everything without its boards, or with a board that is not one, is not an export", () => {
    const base = { version: 1, exportedAt: "2026-01-01T00:00:00Z", scope: "all", cards: [] };
    expect(bad(JSON.stringify(base)).key).toBe("notExport");
    expect(bad(JSON.stringify({ ...base, boards: [{ board: { name: "" }, cards: [] }] })).key).toBe("invalid");
    expect(bad(JSON.stringify({ ...base, boards: [{ board: { name: "A" } }] })).key).toBe("notExport");
    expect(bad(JSON.stringify({ ...base, boards: Array.from({ length: 13 }, () => ({ board: { name: "A" }, cards: [] })) })).key).toBe("tooMany");
  });
});
