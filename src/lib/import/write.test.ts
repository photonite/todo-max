import { describe, expect, test } from "vitest";
import { COLORS } from "@/lib/todos/notes";
import type { ImportCard, ImportPlan } from "./parse";
import { importPayload, uniqueName, type Existing } from "./write";

const card = (title: string, over: Partial<ImportCard> = {}): ImportCard => ({
  kind: "todo", title, description: null, dueDate: null, status: "open", attachments: [], look: { frame: null, size: null }, cards: [], ...over,
});
const board = { name: "Home", color: "blue" as const, sort: "newest" as const, surface: "dots" as const, tint: "natural" as const };
/** `count` boards of the person's own, at positions 1024, 2048…, and the default board, called Focus. */
const existing = (count = 0, names: string[] = []): Existing => ({
  names: [...names, ...Array.from({ length: count - names.length }, (_, i) => `Board ${i}`), "Focus"],
  colors: ["yellow"],
  positions: Array.from({ length: count }, (_, i) => (i + 1) * 1024),
});
const payload = (plan: ImportPlan, have = existing(), into?: Parameters<typeof importPayload>[2]) => {
  const planned = importPayload(plan, have, into);
  if (!planned.ok) throw new Error(planned.reason);
  return planned.payload;
};

describe("what is sent for a card file", () => {
  test("a card goes to Unsorted with what is inside it, each with its status", () => {
    const [group] = payload({ scope: "card", cards: [card("trip", { status: "done", attachments: [{ name: "Map", url: "https://example.com/" }], cards: [card("flights", { status: "done", description: "d" }), card("ideas", { kind: "note" })] })] }).groups;
    expect(group.board).toBeNull();
    expect(group.place).toEqual({ kind: "unsorted" });
    expect(group.cards[0]).toMatchObject({ title: "trip", status: "done", attachments: [{ name: "Map", url: "https://example.com/" }] });
    expect(group.cards[0].cards).toEqual([
      { title: "flights", kind: "todo", description: "d", due_date: null, status: "done", attachments: [], cards: [] },
      { title: "ideas", kind: "note", description: null, due_date: null, status: "open", attachments: [], cards: [] },
    ]);
  });

  test("a card file goes where it is asked: onto a board, into Focus, or to Unsorted", () => {
    const plan: ImportPlan = { scope: "card", cards: [card("a")] };
    expect(payload(plan, existing(), { board: "b-1", shared: true }).groups[0].place).toEqual({ kind: "board", board: "b-1", shared: true });
    expect(payload(plan, existing(), "focus").groups[0].place).toEqual({ kind: "focus" });
    expect(payload(plan).groups[0].place).toEqual({ kind: "unsorted" });
  });

  test("a card at the top keeps its look, or gets a colour and plain paper; a due date goes only with a kind that has one", () => {
    const [kept, plain] = payload({ scope: "card", cards: [card("t", { look: { color: "pink", paper: "kraft", frame: "tape", size: "large" } })] }).groups[0].cards
      .concat(payload({ scope: "card", cards: [card("n", { kind: "note", dueDate: "2027-01-01" })] }).groups[0].cards);
    expect(kept).toMatchObject({ color: "pink", paper: "kraft", frame: "tape", size: "large" });
    expect(COLORS).toContain(plain.color);
    expect(plain).toMatchObject({ paper: "plain", frame: null, size: null, due_date: null });
  });
});

describe("what is sent for a board", () => {
  test("the board comes with its look and sort, after the last of the person's boards, and its cards", () => {
    const [group] = payload({ scope: "board", board, cards: [card("a"), card("b")] }, existing(2)).groups;
    expect(group.board).toEqual({ name: "Home", color: "blue", surface: "dots", tint: "natural", sort: "newest", position: 3072 });
    expect(group.cards.map((c) => c.title)).toEqual(["a", "b"]);
  });

  test("a board with no colour gets one not in use", () => {
    const [group] = payload({ scope: "board", board: { ...board, color: null }, cards: [] }, { names: ["Focus"], colors: COLORS.filter((c) => c !== "green"), positions: [] }).groups;
    expect(group.board?.color).toBe("green");
  });

  test("a name that is taken, in any case, or is the default board's, gets a number", () => {
    expect(uniqueName("Home", ["Work"])).toBe("Home");
    expect(uniqueName("Home", ["home"])).toBe("Home (2)");
    expect(uniqueName("Home", ["Home", "HOME (2)"])).toBe("Home (3)");
    expect(payload({ scope: "board", board, cards: [] }, existing(1, ["Home"])).groups[0].board?.name).toBe("Home (2)");
    expect(payload({ scope: "board", board: { ...board, name: "focus" }, cards: [] }).groups[0].board?.name).toBe("focus (2)");
  });

  test("a long name is cut so the number still fits in 40 characters", () => {
    const name = "x".repeat(40);
    const next = uniqueName(name, [name]);
    expect(next).toBe(`${"x".repeat(36)} (2)`);
    expect([...next]).toHaveLength(40);
    expect([...uniqueName("😀".repeat(40), ["😀".repeat(40)])]).toHaveLength(40);
  });

  test("at the most boards allowed, nothing is asked for", () => {
    expect(importPayload({ scope: "board", board, cards: [card("a")] }, existing(11))).toEqual({ ok: false, reason: "tooManyBoards" });
    expect(importPayload({ scope: "board", board, cards: [] }, existing(10)).ok).toBe(true);
    // A card file makes no board, so it is not counted.
    expect(importPayload({ scope: "card", cards: [card("a")] }, existing(11)).ok).toBe(true);
  });
});

describe("what is sent for everything", () => {
  const all: ImportPlan = { scope: "all", boards: [{ board, cards: [card("a")] }, { board: { ...board, name: "Work" }, cards: [card("b")] }], cards: [card("loose")] };

  test("each board with its cards, one after another, and the cards that were in Unsorted go there wherever it was started", () => {
    const { groups } = payload(all, existing(1), { board: "ignored", shared: false });
    expect(groups.map((g) => [g.board?.name ?? null, g.board?.position ?? null, g.place, g.cards.map((c) => c.title)])).toEqual([
      ["Home", 2048, { kind: "unsorted" }, ["a"]],
      ["Work", 3072, { kind: "unsorted" }, ["b"]],
      [null, null, { kind: "unsorted" }, ["loose"]],
    ]);
  });

  test("two boards of one name, or one of a name already used, are told apart", () => {
    const twice: ImportPlan = { scope: "all", boards: [{ board, cards: [] }, { board, cards: [] }], cards: [] };
    expect(payload(twice, existing(1, ["Home"])).groups.map((g) => g.board?.name)).toEqual(["Home (2)", "Home (3)", undefined]);
  });

  test("boards that would pass the most allowed are refused before anything is asked", () => {
    expect(importPayload(all, existing(10))).toEqual({ ok: false, reason: "tooManyBoards" });
    expect(importPayload(all, existing(9)).ok).toBe(true);
  });
});
