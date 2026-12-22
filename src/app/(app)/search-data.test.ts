import { describe, expect, test, vi } from "vitest";
import type { TodoRow } from "@/lib/todos/view";

vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));

import { loadSearchData } from "./search-data";

const BOARD = "11111111-1111-4111-8111-111111111111";
const card = (over: Partial<TodoRow> = {}): TodoRow => ({
  id: "card", owner_id: "olga", kind: "todo", title: "Plan the trip", color: "yellow", paper: "plain", description: null, description_version: 0, due_date: null,
  status: "open", created_at: "2026-01-01", todo_pins: [], todo_members: [], todo_invites: [], todo_links: [], todo_assignees: [], ...over,
});

/** A Supabase client that answers each table or function with fixed rows, the way a query for one person would. */
function client(rows: { overview: unknown[]; todos: TodoRow[]; focus?: string[] }) {
  const answers: Record<string, unknown> = {
    todos: rows.todos,
    profiles: [{ id: "olga", display_name: "Olga", avatar_url: null }, { id: "sam", display_name: "Sam", avatar_url: null }],
    boards: [], todo_boards: [], todo_focus: (rows.focus ?? []).map((todo_id) => ({ todo_id })), board_cards: [{ todo_id: "card", board_id: BOARD }], board_member_sorts: [], board_preferences: null,
    todo_overview: rows.overview,
    get_shared_boards: [{ id: BOARD, owner_id: "olga", name: "Trip", color: "blue", surface: "dots", surface_tint: "natural", share_order: false, share_styling: false }],
  };
  const result = (name: string) => {
    const data = answers[name];
    const done = Promise.resolve({ data, error: null });
    return Object.assign(done, { order: () => done, maybeSingle: () => done });
  };
  return { from: (name: string) => ({ select: () => result(name) }), rpc: (name: string) => result(name) } as never;
}

describe("loadSearchData", () => {
  const overview = [{ todo_id: "card", parent_id: null, people: ["olga", "sam"], manages: false, board_people: ["sam"] }];

  test("a card someone is on only through a shared board is on that board, not on their Focus or in Unsorted", async () => {
    const { cards, boards } = await loadSearchData(client({ overview, todos: [card()] }), "sam");
    expect(cards.map((c) => c.boards)).toEqual([[BOARD]]);
    expect(boards.some((b) => b.id === "unsorted")).toBe(false);
  });

  test("a card is on Focus only when it was put there", async () => {
    const owner = await loadSearchData(client({ overview, todos: [card()], focus: ["card"] }), "olga");
    expect(owner.cards[0].boards).toEqual([BOARD, null]);
    const direct = await loadSearchData(client({ overview, todos: [card({ todo_members: [{ user_id: "sam", joined_at: "1", ended_at: null }] })], focus: ["card"] }), "sam");
    expect(direct.cards[0].boards).toEqual([BOARD, null]);
    const loose = await loadSearchData(client({ overview, todos: [card({ todo_members: [{ user_id: "sam", joined_at: "1", ended_at: null }] })] }), "sam");
    expect(loose.cards[0].boards).toEqual([BOARD]);
  });

  test("Unsorted is not offered when nothing is in it", async () => {
    const { boards } = await loadSearchData(client({ overview, todos: [card()], focus: ["card"] }), "olga");
    expect(boards.some((b) => b.id === "unsorted")).toBe(false);
  });
});
