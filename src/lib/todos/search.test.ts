import { describe, expect, test } from "vitest";
import { normalize, pieces, searchCards, words, type SearchCard } from "./search";

const card = (id: string, title: string, over: Partial<SearchCard> = {}): SearchCard => ({
  id, kind: "todo", title, description: null, color: "yellow", paper: "plain", frame: null, size: null, status: "open", parentId: null, noteId: id, noteTitle: title,
  boards: [null], created_at: "2026-01-01T00:00:00Z",
  facts: { id, status: "todo", owner: "lena", assignees: [] }, ...over,
});
const ids = (cards: SearchCard[], query: string, scope?: Parameters<typeof searchCards>[2]) => searchCards(cards, query, scope).map((h) => h.card.id);

describe("normalising", () => {
  test("case and accents", () => {
    expect(normalize("Café DEL Año")).toBe("cafe del ano");
  });
  test("Arabic variants and marks are one letter", () => {
    expect(normalize("أحمد")).toBe(normalize("احمد"));
    expect(normalize("إسلام")).toBe(normalize("اسلام"));
    expect(normalize("مدرسة")).toBe(normalize("مدرسه"));
    expect(normalize("على")).toBe(normalize("علي"));
    expect(normalize("كَتَبَ")).toBe(normalize("كتب"));
    expect(normalize("مـــدرسة")).toBe(normalize("مدرسة"));
  });
  test("words ignore punctuation and blanks", () => {
    expect(words("  Cafe,  budget! ")).toEqual(["cafe", "budget"]);
    expect(words("   ")).toEqual([]);
  });
});

describe("matching", () => {
  const cards = [
    card("a", "Presupuesto del Café, budget"),
    card("b", "Pack the tent"),
    card("c", "Book the cabin", { description: "Ask about the tent rental and the budget" }),
  ];
  test("an empty query finds nothing", () => {
    expect(ids(cards, "")).toEqual([]);
    expect(ids(cards, "   ")).toEqual([]);
  });
  test("case and accents", () => {
    expect(ids(cards, "cafe BUDGET")).toEqual(["a"]);
  });
  test("every word, in any order", () => {
    expect(ids(cards, "tent pack")).toEqual(["b"]);
    expect(ids(cards, "tent nothing")).toEqual([]);
  });
  test("the description counts, and shows the text around the match", () => {
    const hit = searchCards(cards, "rental")[0];
    expect(hit.card.id).toBe("c");
    expect(hit.rank).toBe(2);
    expect(hit.title).toEqual([]);
    const snippet = hit.snippet!;
    expect(pieces(snippet.text, snippet.ranges).find((p) => p.hit)!.text).toBe("rental");
  });
  test("a title match comes before a description match, and the word start before the middle", () => {
    const list = [
      card("inside", "Content plan"),
      card("body", "Camping", { description: "tent" }),
      card("start", "Tent poles"),
    ];
    expect(ids(list, "tent")).toEqual(["start", "inside", "body"]);
    expect(searchCards(list, "tent").map((h) => h.rank)).toEqual([0, 1, 2]);
  });
  test("a note comes before a subtask of the same rank, then the newest", () => {
    const list = [
      card("old", "Budget", { created_at: "2026-01-01T00:00:00Z" }),
      card("sub", "Budget lines", { parentId: "old", created_at: "2026-03-01T00:00:00Z" }),
      card("new", "Budget plan", { created_at: "2026-02-01T00:00:00Z" }),
    ];
    expect(ids(list, "budget")).toEqual(["new", "old", "sub"]);
  });
  test("done cards are found too", () => {
    const done = [card("d", "Finished report", { status: "done", facts: { id: "d", status: "done", owner: "lena", assignees: [] } })];
    expect(ids(done, "report")).toEqual(["d"]);
  });
  test("Arabic variants match", () => {
    expect(ids([card("x", "اجتماع الأسبوع")], "الاسبوع")).toEqual(["x"]);
  });
});

describe("highlighting", () => {
  test("the original text is cut where the match is, even when folding changed its length", () => {
    const hit = searchCards([card("a", "Café budget")], "cafe")[0];
    expect(pieces("Café budget", hit.title)).toEqual([{ text: "Café", hit: true }, { text: " budget", hit: false }]);
  });
  test("overlapping words are one range", () => {
    const hit = searchCards([card("a", "budget")], "bud budget")[0];
    expect(hit.title).toEqual([[0, 6]]);
  });
});

describe("scope", () => {
  const cards = [
    card("home", "Budget at home", { boards: [null] }),
    card("trip", "Budget for the trip", { boards: ["trip"] }),
    card("both", "Budget on two", { boards: [null, "trip"] }),
  ];
  test("every card by default", () => {
    expect(ids(cards, "budget").sort()).toEqual(["both", "home", "trip"]);
  });
  test("one board narrows it, the default board included", () => {
    expect(ids(cards, "budget", { board: "trip" }).sort()).toEqual(["both", "trip"]);
    expect(ids(cards, "budget", { board: null }).sort()).toEqual(["both", "home"]);
  });
  test("a board the person left contributes nothing: its cards carry no board for them", () => {
    expect(ids([card("gone", "Budget", { boards: [] })], "budget", { board: "left" })).toEqual([]);
  });
});
