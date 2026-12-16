import { describe, expect, test } from "vitest";
import { reopenTarget, sharingLabel, toTodo, type TodoRow } from "./view";

const names = new Map(["Alice", "Sam", "Mia", "Jo"].map((name) => [name.toLowerCase(), { name, avatar: null as string | null }]));
const row = (over: Partial<TodoRow> = {}): TodoRow => ({
  id: "1", owner_id: "alice", title: "t", color: "yellow", paper: "plain", description: null, description_version: 0, due_date: null,
  status: "open", created_at: "2026-01-01",
  todo_pins: [], todo_members: [], todo_invites: [], todo_links: [], todo_description_history: [], ...over,
});
const member = (id: string, joined: string, ended: string | null = null) => ({ user_id: id, joined_at: joined, ended_at: ended });
const invite = (over = {}) => ({ id: "i1", invited_email: "x@y.z", accepted_at: null, declined_at: null, revoked_at: null, ...over });
const label = (over: Partial<TodoRow>, as = "alice") => sharingLabel(toTodo(row(over), as, names), as);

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

  test("history is newest first", () => {
    const entry = (id: number) => ({ id, author_name: "a", previous: null, next: null, created_at: "" });
    const t = toTodo(row({ todo_description_history: [entry(1), entry(3), entry(2)] }), "alice", names);
    expect(t.history.map((h) => h.id)).toEqual([3, 2, 1]);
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
