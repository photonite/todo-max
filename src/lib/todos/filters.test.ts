import { describe, expect, test } from "vitest";
import { factsOf, matches, none, NOBODY, statusGroup, type Facts, type Selection } from "./filters";

const item = (id: string, parentId: string | null, assignees: string[] = []) => ({
  id, parentId, status: "open" as const, owner: { id: "lena" }, assignees: assignees.map((a) => ({ id: a })),
});

describe("notes", () => {
  const pick = (over: Partial<Selection>) => ({ ...none, ...over });
  const note: Facts = { id: "n", status: "note", owner: "sam", assignees: [] };
  test("a card without a status is a note", () => {
    expect(statusGroup(null)).toBe("note");
  });
  test("a note is shown with no filters, and hidden by a status that is not notes", () => {
    expect(matches(note, none)).toBe(true);
    expect(matches(note, pick({ status: ["todo"] }))).toBe(false);
    expect(matches(note, pick({ status: ["todo", "note"] }))).toBe(true);
  });
  test("notes alone", () => {
    expect(matches(note, pick({ status: ["note"] }))).toBe(true);
    expect(matches({ ...note, status: "todo" }, pick({ status: ["note"] }))).toBe(false);
  });
});

describe("facts", () => {
  test.each([["open", "todo"], ["accepted", "todo"], ["in_progress", "doing"], ["done", "done"]] as const)("%s is %s", (status, group) => {
    expect(statusGroup(status)).toBe(group);
  });
  test("assignees include those of subtasks at any depth, once each", () => {
    const all = [item("trip", null), item("hotel", "trip", ["sam"]), item("parking", "hotel", ["mia", "sam"]), item("other", null, ["luca"])];
    expect(factsOf(all[0], all).assignees.sort()).toEqual(["mia", "sam"]);
  });
});

describe("matching", () => {
  const facts: Facts = { id: "1", status: "doing", owner: "sam", assignees: ["lena"] };
  const pick = (over: Partial<Selection>) => ({ ...none, ...over });
  test.each<[string, Partial<Selection>, boolean]>([
    ["no filters", {}, true],
    ["its status", { status: ["doing"] }, true],
    ["another status", { status: ["done"] }, false],
    ["either status", { status: ["done", "doing"] }, true],
    ["its owner", { owners: ["sam"] }, true],
    ["another owner", { owners: ["mia"] }, false],
    ["either owner", { owners: ["mia", "sam"] }, true],
    ["its assignee", { assignees: ["lena"] }, true],
    ["nobody", { assignees: [NOBODY] }, false],
    ["status and owner", { status: ["doing"], owners: ["sam"] }, true],
    ["status but not owner", { status: ["doing"], owners: ["mia"] }, false],
  ])("%s", (_, over, expected) => {
    expect(matches(facts, pick(over))).toBe(expected);
  });
  test("a done note is shown only when done is selected", () => {
    const done: Facts = { ...facts, status: "done" };
    expect(matches(done, none)).toBe(false);
    expect(matches(done, pick({ owners: ["sam"] }))).toBe(false);
    expect(matches(done, pick({ status: ["done"] }))).toBe(true);
  });
  test("while searching a done note is shown, unless a status says otherwise", () => {
    const done: Facts = { ...facts, status: "done" };
    expect(matches(done, none, true)).toBe(true);
    expect(matches(done, pick({ status: ["doing"] }), true)).toBe(false);
    expect(matches(done, pick({ owners: ["mia"] }), true)).toBe(false);
  });
  test("nobody matches a note with no assignees", () => {
    expect(matches({ ...facts, assignees: [] }, pick({ assignees: [NOBODY] }))).toBe(true);
    expect(matches({ ...facts, assignees: [] }, pick({ assignees: ["lena"] }))).toBe(false);
  });
});
