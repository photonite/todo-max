import { describe, expect, test } from "vitest";
import { formatDueDate, isOverdue, isSort, moveNote, orderTodos, splitDone } from "./order";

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

test("a note has no status, so it is never split off as done", () => {
  const { active, done } = splitDone([{ id: "note", status: null }, { id: "finished", status: "done" }]);
  expect(ids(active)).toEqual(["note"]);
  expect(ids(done)).toEqual(["finished"]);
});

test("sorted by due date, notes come after the dated cards in their usual order", () => {
  const card = (id: string, day: number, due: string | null) => ({ ...todo(id, day), due_date: due });
  expect(ids(orderTodos([card("note", 5, null), card("late", 1, "2026-12-30"), card("soon", 2, "2026-12-20")], "due"))).toEqual(["soon", "late", "note"]);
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

const note = (id: string, day: number, over: { pinned?: boolean; title?: string; due_date?: string | null } = {}) => ({ ...todo(id, day, over.pinned), title: over.title ?? id, due_date: over.due_date ?? null });

test("oldest first", () => {
  expect(ids(orderTodos([note("a", 2), note("b", 1), note("c", 3)], "oldest"))).toEqual(["b", "a", "c"]);
});

test("soonest due date first, and no date last", () => {
  const list = [note("none", 3), note("late", 1, { due_date: "2026-12-30" }), note("soon", 2, { due_date: "2026-12-20" })];
  expect(ids(orderTodos(list, "due"))).toEqual(["soon", "late", "none"]);
});

test("title order ignores case", () => {
  expect(ids(orderTodos([note("1", 1, { title: "banana" }), note("2", 2, { title: "Apple" }), note("3", 3, { title: "cherry" })], "title"))).toEqual(["2", "1", "3"]);
});

test("pinned notes are first in every sort", () => {
  const list = [note("a", 1, { title: "Apple" }), note("z", 2, { title: "Zed", pinned: true }), note("m", 3, { title: "Mango" })];
  for (const sort of ["newest", "oldest", "due", "title", "custom"] as const) expect(ids(orderTodos(list, sort))[0]).toBe("z");
});

test("custom order follows the positions, and a note not arranged yet comes first on its side, newest first", () => {
  const list = [note("a", 2), note("b", 3), note("c", 4), note("new-old", 1), note("new", 5), note("pin", 4, { pinned: true })];
  const positions = new Map([["a", 0], ["b", 1024], ["c", 2048]]);
  expect(ids(orderTodos(list, "custom", positions))).toEqual(["pin", "new", "new-old", "a", "b", "c"]);
});

test("custom order is not changed by sorting another way", () => {
  const list = [note("a", 1, { title: "B" }), note("b", 2, { title: "A" })];
  const positions = new Map([["a", 0], ["b", 1024]]);
  orderTodos(list, "title", positions);
  expect(ids(orderTodos(list, "custom", positions))).toEqual(["a", "b"]);
});

test("a sort is one of the known ones", () => {
  expect(isSort("custom")).toBe(true);
  expect(isSort("random")).toBe(false);
});

describe("moving a note", () => {
  const pinned = new Set(["p1", "p2"]);
  const order = ["p1", "p2", "a", "b", "c"];
  test("goes before the note it is dropped on", () => {
    expect(moveNote(order, pinned, "c", "a")).toEqual(["p1", "p2", "c", "a", "b"]);
  });
  test("goes last with nothing after it", () => {
    expect(moveNote(order, pinned, "a", null)).toEqual(["p1", "p2", "b", "c", "a"]);
  });
  test("an unpinned note dropped above a pinned one ends first among the unpinned", () => {
    expect(moveNote(order, pinned, "b", "p1")).toEqual(["p1", "p2", "b", "a", "c"]);
  });
  test("a pinned note dropped below an unpinned one stays among the pinned", () => {
    expect(moveNote(order, pinned, "p1", null)).toEqual(["p2", "p1", "a", "b", "c"]);
  });
});
