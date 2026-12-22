import { describe, expect, test } from "vitest";
import { countBelow, reopenTarget, sharingLabel, toTodo, toTodos, type OverviewRow, type TodoRow } from "./view";
import { translatorFor } from "@/i18n/translate";

const names = new Map(["Alice", "Sam", "Mia", "Jo"].map((name) => [name.toLowerCase(), { name, avatar: null as string | null }]));
const row = (over: Partial<TodoRow> = {}): TodoRow => ({
  id: "1", owner_id: "alice", kind: "todo", title: "t", color: "yellow", paper: "plain", description: null, description_version: 0, due_date: null,
  status: "open", created_at: "2026-01-01",
  todo_pins: [], todo_members: [], todo_invites: [], todo_links: [], todo_assignees: [], ...over,
});
const member = (id: string, joined: string, ended: string | null = null) => ({ user_id: id, joined_at: joined, ended_at: ended });
const invite = (over = {}) => ({ id: "i1", invited_email: "x@y.z", accepted_at: null, declined_at: null, revoked_at: null, ...over });
const label = (over: Partial<TodoRow>, as = "alice") => sharingLabel(toTodo(row(over), as, names), as, translatorFor("en", "sharing"));

describe("toTodo", () => {
  test("role", () => {
    expect(toTodo(row(), "alice", names).role).toBe("owner");
    expect(toTodo(row(), "sam", names).role).toBe("recipient");
  });

  test("members are current only, in the order they joined", () => {
    const t = toTodo(row({ todo_members: [member("mia", "2026-02-02"), member("sam", "2026-02-01"), member("jo", "2026-02-03", "2026-03-01")] }), "alice", names);
    expect(t.members).toEqual([{ id: "sam", name: "Sam", avatar: null }, { id: "mia", name: "Mia", avatar: null }]);
  });

  test("invites exclude accepted and withdrawn ones, and flag declined ones", () => {
    const t = toTodo(row({ todo_invites: [invite(), invite({ id: "i2", declined_at: "x" }), invite({ id: "i3", accepted_at: "x" }), invite({ id: "i4", revoked_at: "x" })] }), "alice", names);
    expect(t.invites.map((i) => [i.id, i.declined])).toEqual([["i1", false], ["i2", true]]);
  });

  test("the link is on only while one is not revoked", () => {
    expect(toTodo(row({ todo_links: [{ revoked_at: "x" }] }), "alice", names).linkOn).toBe(false);
    expect(toTodo(row({ todo_links: [{ revoked_at: "x" }, { revoked_at: null }] }), "alice", names).linkOn).toBe(true);
  });

});

describe("sharingLabel", () => {
  test.each<[string, Partial<TodoRow>, string, string | null]>([
    ["not shared", {}, "alice", null],
    ["link on, nobody yet", { todo_links: [{ revoked_at: null }] }, "alice", "Waiting for someone to join"],
    ["pending invite", { todo_invites: [invite()] }, "alice", "Waiting for someone to join"],
    ["only a declined invite", { todo_invites: [invite({ declined_at: "x" })] }, "alice", "Invite declined"],
    ["one member", { todo_members: [member("sam", "1")] }, "alice", "Shared with Sam"],
    ["two members", { todo_members: [member("sam", "1"), member("mia", "2")] }, "alice", "Shared with Sam and Mia"],
    ["three members", { todo_members: [member("sam", "1"), member("mia", "2"), member("jo", "3")] }, "alice", "Shared with Sam, Mia and 1 more"],
    ["as the only member", { todo_members: [member("sam", "1")] }, "sam", "From Alice"],
    ["as one of two", { todo_members: [member("sam", "1"), member("mia", "2")] }, "sam", "From Alice, with Mia"],
  ])("%s", (_, over, as, expected) => expect(label(over, as)).toBe(expected));
});

describe("reopenTarget", () => {
  test("accepted with members, open without", () => {
    expect(reopenTarget({ members: [{ id: "sam", name: "Sam", avatar: null }] })).toBe("accepted");
    expect(reopenTarget({ members: [] })).toBe("open");
  });
});

describe("toTodos", () => {
  const over = (id: string, parent: string | null, people = ["alice"], manages = false): OverviewRow => ({ todo_id: id, parent_id: parent, people, manages, board_people: [] });
  const todos = toTodos(
    [row({ id: "trip" }), row({ id: "hotel", owner_id: "sam", todo_members: [member("jo", "1")], todo_assignees: [{ user_id: "sam" }, { user_id: "jo" }] }), row({ id: "flights", status: "done" }), row({ id: "parking", status: "done" })],
    [over("trip", null, ["alice"], true), over("hotel", "trip", ["mia", "alice", "sam", "jo"]), over("flights", "trip"), over("parking", "hotel")],
    "alice",
    names,
  );
  const get = (id: string) => todos.find((t) => t.id === id)!;

  test("a note under a card is not counted", () => {
    const mixed = toTodos(
      [row({ id: "trip" }), row({ id: "flights", status: "done" }), row({ id: "ideas", kind: "note", status: null })],
      [over("trip", null, ["alice"], true), over("flights", "trip"), over("ideas", "trip")],
      "alice",
      names,
    );
    expect(mixed.find((t) => t.id === "trip")!.subtasks).toEqual({ done: 1, total: 1 });
    expect(mixed.find((t) => t.id === "ideas")!.kind).toBe("note");
  });

  test("counts direct subtasks only", () => {
    expect(get("trip").subtasks).toEqual({ done: 1, total: 2 });
    expect(get("hotel").subtasks).toEqual({ done: 1, total: 1 });
    expect(get("flights").subtasks).toEqual({ done: 0, total: 0 });
  });

  test("people are the owner, direct members, then everyone else by name", () => {
    expect(get("hotel").people.map((p) => p.id)).toEqual(["sam", "jo", "alice", "mia"]);
    expect(get("hotel").members.map((p) => p.id)).toEqual(["jo"]);
  });

  test("people through a shared board come after the members by name, are told apart, and are not members", () => {
    const [trip] = toTodos([row({ id: "trip" })], [{ ...over("trip", null, ["alice", "sam", "mia"]), board_people: ["sam", "mia"] }], "alice", names);
    expect(trip.people.map((p) => p.id)).toEqual(["alice", "mia", "sam"]);
    expect(trip.boardPeople).toEqual(["sam", "mia"]);
    expect(trip.members).toEqual([]);
  });

  test("assignees, by name", () => {
    expect(get("hotel").assignees.map((p) => p.name)).toEqual(["Jo", "Sam"]);
  });

  test("managing and the parent come from the overview", () => {
    expect(get("trip").manages).toBe(true);
    expect(get("hotel").manages).toBe(false);
    expect(get("hotel").parentId).toBe("trip");
    expect(get("trip").parentId).toBeNull();
  });

  test("countBelow counts every level", () => {
    expect(countBelow(todos, "trip")).toBe(3);
    expect(countBelow(todos, "hotel")).toBe(1);
    expect(countBelow(todos, "parking")).toBe(0);
  });
});
