import { expect, test } from "vitest";
import { formatDueDate, isOverdue, orderTodos, splitDone } from "./order";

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

test("done todos are split off, pinned first in each part", () => {
  const t = (id: string, day: number, status: string, pinned = false) => ({ ...todo(id, day, pinned), status });
  const { active, done } = splitDone(orderTodos([t("done-new", 5, "done"), t("open", 3, "open"), t("done-pin", 1, "done", true), t("pin", 2, "accepted", true)]));
  expect(ids(active)).toEqual(["pin", "open"]);
  expect(ids(done)).toEqual(["done-pin", "done-new"]);
});

test.each([
  ["yesterday", "2026-12-15", "open", true],
  ["today", "2026-12-16", "open", false],
  ["tomorrow", "2026-12-17", "in_progress", false],
  ["last year", "2025-12-31", "accepted", true],
  ["done, yesterday", "2026-12-15", "done", false],
])("overdue: %s", (_, due, status, expected) => {
  expect(isOverdue(due, "2026-12-16", status)).toBe(expected);
});
