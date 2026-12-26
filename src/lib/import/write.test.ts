import { describe, expect, test } from "vitest";
import type { ImportCard, ImportPlan } from "./parse";
import { uniqueName, writePlan, type Writer } from "./write";

const card = (title: string, over: Partial<ImportCard> = {}): ImportCard => ({
  kind: "todo", title, description: null, dueDate: null, status: "open", attachments: [], look: { frame: null, size: null }, cards: [], ...over,
});
const board = { name: "Home", color: "blue" as const, sort: "newest" as const, surface: "dots" as const, tint: "natural" as const };

/** A writer that notes every call, and fails on the call number `failAt` (counting from 1). */
function fake(over: { names?: string[]; count?: number; failAt?: number; failDelete?: string; uncertain?: boolean } = {}) {
  const calls: string[] = [];
  let n = 0;
  const alive = new Set<string>();
  const step = (call: string) => {
    calls.push(call);
    if (++n === over.failAt) throw Object.assign(new Error("boom"), { uncertain: !!over.uncertain });
  };
  // The ids are chosen by the caller, so each is known here by a name made from what it holds.
  const alias = new Map<string, string>();
  const a = (id: string) => alias.get(id) ?? id;
  const make = (label: string) => { const id = `id-${label}`; alive.add(id); return id; };
  const made = (id: string, label: string) => { alias.set(id, `id-${label}`); alive.add(`id-${label}`); };
  const writer: Writer = {
    boards: async () => ({ names: over.names ?? [], count: over.count ?? 0 }),
    // Made before the call can fail: a write whose answer is lost has still been made.
    createBoard: async (b, id) => { made(id, `board ${b.name}`); step(`board ${b.name}`); },
    sortBoard: async (id) => { step(`sort ${a(id)}`); },
    deleteBoard: async (id) => { calls.push(`delete ${a(id)}`); if (a(id) === over.failDelete) throw new Error("no"); alive.delete(a(id)); },
    createCard: async (c, b, id) => { made(id, c.title); step(`card ${c.title} ${typeof b === "string" ? b : a(b.board)}`); },
    unsort: async (id) => { step(`unsort ${a(id)}`); },
    addSubcard: async (p, c) => { step(`sub ${c.title} in ${a(p)}`); return make(c.title); },
    describe: async (id) => { step(`describe ${a(id)}`); },
    attach: async (id, at) => { step(`attach ${at.name} to ${a(id)}`); },
    setStatus: async (id, status) => { step(`${status} ${a(id)}`); },
    deleteCard: async (id) => { calls.push(`delete ${a(id)}`); if (a(id) === over.failDelete) throw new Error("no"); alive.delete(a(id)); },
  };
  return { writer, calls, alive };
}

describe("making the cards", () => {
  test("a card goes to Unsorted, its parts inside it, and a done todo is finished after its parts", async () => {
    const plan: ImportPlan = { scope: "card", cards: [card("trip", { status: "done", attachments: [{ name: "Map", url: "https://example.com/" }], cards: [card("flights", { status: "done", description: "d" }), card("ideas", { kind: "note" })] })] };
    const { writer, calls } = fake();
    expect(await writePlan(writer, plan)).toEqual({ ok: true, board: null });
    expect(calls).toEqual([
      "card trip focus", "unsort id-trip", "attach Map to id-trip", "sub flights in id-trip", "describe id-flights", "done id-flights", "sub ideas in id-trip", "done id-trip",
    ]);
  });

  test("a card file goes where it is asked: onto a board, into Focus, or to Unsorted", async () => {
    const plan: ImportPlan = { scope: "card", cards: [card("a")] };
    const onto = fake();
    await writePlan(onto.writer, plan, { board: "b-1", shared: true });
    expect(onto.calls).toEqual(["card a b-1"]);
    const focus = fake();
    await writePlan(focus.writer, plan, "focus");
    expect(focus.calls).toEqual(["card a focus"]);
    const unsorted = fake();
    await writePlan(unsorted.writer, plan);
    expect(unsorted.calls).toEqual(["card a focus", "unsort id-a"]);
  });

  test("a card inside another is made with its title and kind only, and the root is given its own look", async () => {
    const seen: ImportCard[] = [];
    const { writer } = fake();
    const spy: Writer = { ...writer, createCard: async (c, b, id) => { seen.push(c); return writer.createCard(c, b, id); }, addSubcard: async (p, c) => { seen.push(c); return writer.addSubcard(p, c); } };
    await writePlan(spy, { scope: "card", cards: [card("t", { look: { color: "pink", paper: "kraft", frame: "tape", size: "large" }, cards: [card("s")] })] });
    expect(seen[0].look.color).toBe("pink");
    expect(seen[1].look).toEqual({ frame: null, size: null });
  });
});

describe("making a board", () => {
  test("the board is made first and its cards go onto it", async () => {
    const { writer, calls } = fake();
    const result = await writePlan(writer, { scope: "board", board, cards: [card("a"), card("b")] });
    expect(result).toEqual({ ok: true, board: expect.any(String) });
    expect(calls).toEqual(["board Home", "sort id-board Home", "card a id-board Home", "card b id-board Home"]);
  });

  test("a name that is taken, in any case, or is the default board's, gets a number", async () => {
    expect(uniqueName("Home", ["Work"])).toBe("Home");
    expect(uniqueName("Home", ["home"])).toBe("Home (2)");
    expect(uniqueName("Home", ["Home", "HOME (2)"])).toBe("Home (3)");
    const { writer, calls } = fake({ names: ["Home"] });
    await writePlan(writer, { scope: "board", board, cards: [] });
    expect(calls).toEqual(["board Home (2)", "sort id-board Home (2)"]);
  });

  test("a long name is cut so the number still fits in 40 characters", () => {
    const name = "x".repeat(40);
    const next = uniqueName(name, [name]);
    expect(next).toBe(`${"x".repeat(36)} (2)`);
    expect([...next]).toHaveLength(40);
    expect([...uniqueName("😀".repeat(40), ["😀".repeat(40)])]).toHaveLength(40);
  });

  test("at the most boards allowed, nothing is made", async () => {
    const { writer, calls } = fake({ count: 11 });
    expect(await writePlan(writer, { scope: "board", board, cards: [card("a")] })).toEqual({ ok: false, reason: "tooManyBoards" });
    expect(calls).toEqual([]);
    expect((await writePlan(fake({ count: 10 }).writer, { scope: "board", board, cards: [] })).ok).toBe(true);
  });
});

describe("everything", () => {
  const all: ImportPlan = { scope: "all", boards: [{ board, cards: [card("a")] }, { board: { ...board, name: "Work" }, cards: [card("b")] }], cards: [card("loose")] };

  test("each board is made with its cards, and the cards that were in Unsorted go there", async () => {
    const { writer, calls } = fake();
    expect(await writePlan(writer, all, { board: "ignored", shared: false })).toEqual({ ok: true, board: null });
    expect(calls).toEqual(["board Home", "sort id-board Home", "card a id-board Home", "board Work", "sort id-board Work", "card b id-board Work", "card loose focus", "unsort id-loose"]);
  });

  test("two boards of one name, or one of a name already used, are told apart", async () => {
    const twice: ImportPlan = { scope: "all", boards: [{ board, cards: [] }, { board, cards: [] }], cards: [] };
    const { writer, calls } = fake({ names: ["Home"] });
    await writePlan(writer, twice);
    expect(calls.filter((c) => c.startsWith("board"))).toEqual(["board Home (2)", "board Home (3)"]);
  });

  test("boards that would pass the most allowed are refused before any is made", async () => {
    const { writer, calls } = fake({ count: 10 });
    expect(await writePlan(writer, all)).toEqual({ ok: false, reason: "tooManyBoards" });
    expect(calls).toEqual([]);
    expect((await writePlan(fake({ count: 9 }).writer, all)).ok).toBe(true);
  });

  test("a failure in the last of them deletes every board and card made", async () => {
    const total = fake();
    await writePlan(total.writer, all);
    const { writer, alive } = fake({ failAt: total.calls.length - 1 });
    expect(await writePlan(writer, all)).toEqual({ ok: false, reason: "failed" });
    expect([...alive].filter((id) => /^id-(board|a$|b$|loose)/.test(id))).toEqual([]);
  });
});

describe("a failure part-way", () => {
  const plan: ImportPlan = { scope: "board", board, cards: [card("a", { cards: [card("a1"), card("a2")] }), card("b", { cards: [card("b1")] }), card("c")] };

  test("whichever write fails, everything made is deleted", async () => {
    const total = fake();
    await writePlan(total.writer, plan);
    for (let failAt = 1; failAt <= total.calls.length; failAt++) {
      const { writer, alive } = fake({ failAt });
      expect(await writePlan(writer, plan)).toEqual({ ok: false, reason: "failed" });
      // Sub-cards go with their root, so only the boards and roots need deleting by hand.
      expect([...alive].filter((id) => id === "id-board Home" || ["id-a", "id-b", "id-c"].includes(id))).toEqual([]);
    }
  });

  test("the cards go before the board, newest first", async () => {
    const { writer, calls } = fake({ failAt: 7 });
    await writePlan(writer, plan);
    expect(calls.filter((c) => c.startsWith("delete"))).toEqual(["delete id-b", "delete id-a", "delete id-board Home"]);
  });

  test("when the undoing fails too, it says some may be left, and still deletes the rest", async () => {
    const { writer, calls } = fake({ failAt: 7, failDelete: "id-b" });
    expect(await writePlan(writer, plan)).toEqual({ ok: false, reason: "failed", incomplete: true });
    expect(calls).toContain("delete id-board Home");
    expect(calls).toContain("delete id-a");
  });

  test("a create whose answer was lost may land after the undoing, so it says some may be left", async () => {
    const { writer, alive } = fake({ failAt: 1, uncertain: true });
    expect(await writePlan(writer, plan)).toEqual({ ok: false, reason: "failed", incomplete: true });
    expect(alive.size).toBe(0);
  });
});
