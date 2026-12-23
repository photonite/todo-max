import { describe, expect, test } from "vitest";
import type { ActivityRow } from "@/lib/todos/activity";
import type { CommentRow } from "@/lib/todos/timeline";
import { toProfiles, toTodos, type OverviewRow, type TodoRow } from "@/lib/todos/view";
import { buildCard, childrenOf, exportBoardFile, exportCard, idsIn, NO_DETAILS } from "./build";
import { parseOptions, type ExportOptions } from "./options";

const NOW = new Date("2026-12-22T10:00:00Z");
const profiles = toProfiles([{ id: "sam", display_name: "Sam", avatar_url: null }, { id: "lena", display_name: "Lena", avatar_url: null }]);
const row = (id: string, over: Partial<TodoRow> = {}): TodoRow => ({
  id, owner_id: "sam", kind: "todo", title: id, color: "yellow", paper: "plain", description: null, description_version: 0, due_date: null,
  status: "open", created_at: "2026-01-01T00:00:00Z", todo_pins: [], todo_members: [], todo_invites: [], todo_links: [], todo_assignees: [], ...over,
});
const link = (todo_id: string, parent_id: string | null): OverviewRow => ({ todo_id, parent_id, people: ["sam"], manages: true, board_people: [] });
const opts = (query = ""): ExportOptions => {
  const parsed = parseOptions(new URLSearchParams(query));
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.options;
};
const comment = (id: number, body: string | null, over: Partial<CommentRow> = {}): CommentRow => ({ id, author_id: "lena", author_name: "Lena", body, created_at: `2026-02-0${id}T00:00:00Z`, edited_at: null, deleted_at: null, ...over });

// "trip" holds a sub-task "flights", which holds a subnote "window seat", and a note "hotels".
const todos = toTodos(
  [
    row("trip", { due_date: "2026-12-24", todo_pins: [{ user_id: "sam" }] }),
    row("flights", { status: "done", created_at: "2026-01-02T00:00:00Z" }),
    row("seat", { kind: "note", status: null, created_at: "2026-01-03T00:00:00Z" }),
    row("hotels", { kind: "note", status: null, created_at: "2026-01-01T12:00:00Z", todo_attachments: [{ id: "a", name: "Map", url: "https://example.com/map", added_by: "sam", created_at: "2026-01-02T00:00:00Z" }] }),
  ],
  [link("trip", null), link("flights", "trip"), link("seat", "flights"), link("hotels", "trip")],
  "sam", profiles,
);

describe("a card export", () => {
  test("holds the card and everything inside it, at every level", () => {
    const file = exportCard(todos, "trip", opts(), NO_DETAILS, NOW)!;
    const [trip] = file.cards;
    expect(file).toMatchObject({ version: 1, scope: "card", exportedAt: "2026-12-22T10:00:00.000Z" });
    expect(trip.cards.map((c) => c.id)).toEqual(["hotels", "flights"]);
    expect(trip.cards[1].cards.map((c) => c.id)).toEqual(["seat"]);
  });

  test("a todo carries its status and due date and a note carries neither", () => {
    const [trip] = exportCard(todos, "trip", opts(), NO_DETAILS, NOW)!.cards;
    expect(trip).toMatchObject({ kind: "todo", status: "open", dueDate: "2026-12-24" });
    const hotels = trip.cards[0];
    expect(hotels.kind).toBe("note");
    expect("status" in hotels).toBe(false);
    expect("dueDate" in hotels).toBe(false);
  });

  test("without sub-cards it is the card alone", () => {
    const [trip] = exportCard(todos, "trip", opts("subcards=0"), NO_DETAILS, NOW)!.cards;
    expect(trip.cards).toEqual([]);
    expect(idsIn([todos.find((t) => t.id === "trip")!], childrenOf(todos), false)).toEqual(["trip"]);
  });

  test("a detail turned off is not in the file at all", () => {
    const off = opts("comments=0&activity=0&people=0&attachments=0&arrangement=0");
    const text = JSON.stringify(exportCard(todos, "trip", off, NO_DETAILS, NOW));
    for (const key of ["comments", "activity", "people", "attachments", "arrangement"]) expect(text).not.toContain(`"${key}"`);
    const on = JSON.stringify(exportCard(todos, "trip", opts(), NO_DETAILS, NOW));
    for (const key of ["comments", "activity", "people", "attachments", "arrangement"]) expect(on).toContain(`"${key}"`);
  });

  test("comments and activity come with their authors, oldest first, without deleted ones", () => {
    const activity: ActivityRow = { id: 1, kind: "created", actor_id: "sam", actor_name: "Sam", subject_id: null, subject_name: null, previous: null, next: "trip", created_at: "2026-01-01T00:00:00Z", invite_id: null };
    const details = { comments: new Map([["trip", [comment(2, "second"), comment(1, "first"), comment(3, null, { deleted_at: "2026-03-01T00:00:00Z" })]]]), activity: new Map([["trip", [activity]]]), invitees: new Map<string, string>() };
    const [trip] = exportCard(todos, "trip", opts(), details, NOW)!.cards;
    expect(trip.comments?.map((c) => c.body)).toEqual(["first", "second"]);
    expect(trip.comments?.[0]).toMatchObject({ author: "Lena" });
    expect(trip.activity).toEqual([{ kind: "created", actor: "Sam", actorId: "sam", subject: null, subjectId: null, previous: null, next: "trip", invitee: null, at: "2026-01-01T00:00:00Z" }]);
  });

  test("the arrangement is the person's own: pin, look and where the card is", () => {
    const [trip] = exportCard(todos, "trip", opts(), NO_DETAILS, NOW)!.cards;
    expect(trip.arrangement).toEqual({ color: "yellow", paper: "plain", pinned: true, frame: null, size: null });
    expect(buildCard(todos.find((t) => t.id === "trip")!, opts(), childrenOf(todos), NO_DETAILS, new Map([["trip", 3]])).arrangement).toMatchObject({ position: 3 });
  });

  test("a card the person cannot see is not there", () => {
    expect(exportCard(todos, "elsewhere", opts(), NO_DETAILS, NOW)).toBeNull();
  });

  test("people include who is on a card through the card above or a board, and who invited people are assigned", () => {
    const withPeople = toTodos(
      [row("trip", { todo_invites: [{ id: "i1", invited_email: "ana@example.com", accepted_at: null, declined_at: null, revoked_at: null }], todo_invite_assignees: [{ invite_id: "i1" }] })],
      [{ ...link("trip", null), people: ["sam", "lena"], board_people: ["lena"] }],
      "sam", profiles,
    );
    const people = buildCard(withPeople[0], opts(), childrenOf(withPeople), NO_DETAILS).people;
    expect(people?.inherited).toEqual([{ id: "lena", name: "Lena", via: "board" }]);
    expect(people?.invites).toEqual([{ email: "ana@example.com", declined: false, assigned: true }]);
  });

  test("the same address invited on a card and on the card above stays two invitations", () => {
    const invite = (id: string) => ({ id, invited_email: "ana@example.com", accepted_at: null, declined_at: null, revoked_at: null });
    const both = toTodos(
      [row("trip", { todo_invites: [invite("above")] }), row("flights", { todo_invites: [invite("here")], todo_invite_assignees: [{ invite_id: "here" }] })],
      [link("trip", null), link("flights", "trip")],
      "sam", profiles,
    );
    const flights = buildCard(both.find((t) => t.id === "flights")!, opts(), childrenOf(both), NO_DETAILS).people;
    expect(flights?.invites).toEqual([{ email: "ana@example.com", declined: false, assigned: true }, { email: "ana@example.com", declined: false, assigned: false, inherited: true }]);
  });

  test("sub-cards that stand on the board keep their places too, and a card exported alone keeps its own", () => {
    const places = new Map([["flights", 2], ["trip", 5]]);
    const card = exportCard(todos, "trip", opts(), NO_DETAILS, NOW, places)!.cards[0];
    expect(card.arrangement?.position).toBe(5);
    expect(card.cards.find((c) => c.id === "flights")?.arrangement?.position).toBe(2);
    expect(card.cards.find((c) => c.id === "hotels")?.arrangement).not.toHaveProperty("position");
  });

  test("a person invited only to a sub-card gets it with no ancestor and no address", () => {
    // Lena sees "flights" alone: its parent is not hers, so the overview has none for it, and the invites are the owner's to read.
    const lena = toTodos([row("flights", { title: "Book flights" })], [{ ...link("flights", null), people: ["sam", "lena"], manages: false }], "lena", profiles);
    const text = JSON.stringify(exportCard(lena, "flights", opts(), NO_DETAILS, NOW));
    expect(text).toContain("Book flights");
    expect(text).not.toContain("trip");
    expect(text).not.toContain("@");
    expect(JSON.parse(text).cards[0].people.owner).toEqual({ id: "sam", name: "Sam" });
  });
});

describe("leaving out the cards of other people", () => {
  const board = { id: null, name: "Focus", color: "yellow", sort: "newest", surface: "dots", tint: "natural" };
  const mixed = toTodos(
    [row("mine"), row("mine-inside", { created_at: "2026-01-02T00:00:00Z" }), row("theirs-inside", { owner_id: "lena", created_at: "2026-01-03T00:00:00Z" })],
    [link("mine", null), link("mine-inside", "mine"), link("theirs-inside", "mine")],
    "sam", profiles,
  );
  const roots = mixed.filter((t) => t.id === "mine");

  test("takes them out at every level, not only the top", () => {
    const ids = (query: string) => exportBoardFile(board, roots, mixed, opts(query), NO_DETAILS, new Map(), NOW).cards[0].cards.map((c) => c.id);
    expect(ids("shared=0")).toEqual(["mine-inside"]);
    expect(ids("")).toEqual(["mine-inside", "theirs-inside"]);
    expect(idsIn(roots, childrenOf(mixed, true), true)).toEqual(["mine", "mine-inside"]);
  });

  test("a card of theirs between two of mine does not take mine with it", () => {
    const chain = toTodos(
      [row("top"), row("middle", { owner_id: "lena", created_at: "2026-01-02T00:00:00Z" }), row("bottom", { created_at: "2026-01-03T00:00:00Z" })],
      [link("top", null), link("middle", "top"), link("bottom", "middle")],
      "sam", profiles,
    );
    expect(idsIn([chain[0]], childrenOf(chain, true), true)).toEqual(["top", "bottom"]);
    expect(exportBoardFile(board, [chain[0]], chain, opts("shared=0"), NO_DETAILS, new Map(), NOW).cards[0].cards.map((c) => c.id)).toEqual(["bottom"]);
  });
});
