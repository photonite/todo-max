import { describe, expect, test } from "vitest";
import { reopenTarget, toTodo, type TodoRow } from "./view";

const row = (over: Partial<TodoRow> = {}): TodoRow => ({
  id: "t", owner_id: "alice", title: "flights", description: null, description_version: 0,
  due_date: null, status: "open", created_at: "2026-12-16T10:00:00Z",
  todo_pins: [], todo_shares: [], todo_description_history: [], ...over,
});
const names = new Map([["alice", "Alice"], ["sam", "Sam"]]);
const accepted = [{ recipient_id: "sam", revoked_at: null, declined_at: null }];

describe("toTodo", () => {
  test("unshared", () => {
    expect(toTodo(row(), "alice", names)).toMatchObject({ role: "owner", share: "none", otherName: null });
  });
  test("waiting for acceptance", () => {
    const r = row({ todo_shares: [{ recipient_id: null, revoked_at: null, declined_at: null }] });
    expect(toTodo(r, "alice", names)).toMatchObject({ role: "owner", share: "pending", otherName: null });
  });
  test("a declined invite", () => {
    const r = row({ todo_shares: [{ recipient_id: null, revoked_at: null, declined_at: "2026-12-16" }] });
    expect(toTodo(r, "alice", names)).toMatchObject({ role: "owner", share: "declined", otherName: null });
  });
  test("owner sees the recipient's name", () => {
    expect(toTodo(row({ todo_shares: accepted }), "alice", names)).toMatchObject({ role: "owner", share: "accepted", otherName: "Sam" });
  });
  test("recipient sees the owner's name", () => {
    expect(toTodo(row({ todo_shares: accepted }), "sam", names)).toMatchObject({ role: "recipient", share: "accepted", otherName: "Alice" });
  });
  test("revoked shares are ignored", () => {
    const r = row({ todo_shares: [{ recipient_id: "sam", revoked_at: "2026-12-16", declined_at: null }] });
    expect(toTodo(r, "alice", names)).toMatchObject({ share: "none", otherName: null });
  });
  test("history is newest first", () => {
    const entry = (id: number) => ({ id, author_name: "Sam", previous: null, next: "x", created_at: "" });
    const r = row({ todo_description_history: [entry(1), entry(3), entry(2)] });
    expect(toTodo(r, "alice", names).history.map((h) => h.id)).toEqual([3, 2, 1]);
  });
});

test("reopening goes to accepted only when there is a recipient", () => {
  expect(reopenTarget({ share: "accepted" })).toBe("accepted");
  expect(reopenTarget({ share: "pending" })).toBe("open");
  expect(reopenTarget({ share: "none" })).toBe("open");
});
