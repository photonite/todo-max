import { describe, expect, test } from "vitest";
import { canAssign, hasDue, hasStatus, isKind, KIND_LIST, KINDS } from "./kinds";

describe("kinds", () => {
  test("a todo has a status, a due date and people to assign", () => {
    expect([hasStatus("todo"), hasDue("todo"), canAssign("todo")]).toEqual([true, true, true]);
  });
  test("a note has none of them", () => {
    expect([hasStatus("note"), hasDue("note"), canAssign("note")]).toEqual([false, false, false]);
  });
  test("only the known kinds are kinds", () => {
    expect(KIND_LIST).toEqual(["todo", "note"]);
    expect(isKind("note")).toBe(true);
    expect(isKind("memo")).toBe(false);
    expect(isKind(undefined)).toBe(false);
    // Not an inherited property either.
    expect(isKind("toString")).toBe(false);
  });
  test("every kind says all three things, so a new one cannot leave one out", () => {
    for (const kind of KIND_LIST) expect(Object.keys(KINDS[kind]).sort()).toEqual(["assign", "due", "status"]);
  });
});
