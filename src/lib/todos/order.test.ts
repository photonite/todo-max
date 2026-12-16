import { expect, test } from "vitest";
import { formatDueDate, orderTodos } from "./order";

const todo = (id: string, day: number, pinned = false) => ({
  id,
  pinned,
  created_at: `2026-12-${String(day).padStart(2, "0")}T10:00:00Z`,
});
const ids = (list: { id: string }[]) => list.map((t) => t.id);

test("newest first without pins", () => {
  expect(ids(orderTodos([todo("old", 1), todo("new", 3), todo("mid", 2)]))).toEqual(["new", "mid", "old"]);
});

test("pinned first, each group newest first", () => {
  const list = [todo("new", 4), todo("pin-old", 1, true), todo("mid", 3), todo("pin-new", 2, true)];
  expect(ids(orderTodos(list))).toEqual(["pin-new", "pin-old", "new", "mid"]);
});

test("a due date is formatted as the stored day", () => {
  expect(formatDueDate("2026-12-20")).toBe("Dec 20, 2026");
});
