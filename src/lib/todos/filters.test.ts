import { describe, expect, test } from "vitest";
import { factsOf, matches, none, NOBODY, statusGroup, type Facts, type Selection } from "./filters";

const item = (id: string, parentId: string | null, assignees: string[] = []) => ({
  id, parentId, status: "open" as const, owner: { id: "alaa" }, assignees: assignees.map((a) => ({ id: a })),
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
  const facts: Facts = { id: "1", status: "doing", owner: "sam", assignees: ["alaa"] };
  const pick = (over: Partial<Selection>) => ({ ...none, ...over });
  test.each<[string, Partial<Selection>, boolean]>([
    ["no filters", {}, true],
    ["its status", { status: ["doing"] }, true],
    ["another status", { status: ["done"] }, false],
    ["either status", { status: ["done", "doing"] }, true],
    ["its owner", { owners: ["sam"] }, true],
    ["another owner", { owners: ["mia"] }, false],
    ["either owner", { owners: ["mia", "sam"] }, true],
    ["its assignee", { assignees: ["alaa"] }, true],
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
  test("nobody matches a note with no assignees", () => {
    expect(matches({ ...facts, assignees: [] }, pick({ assignees: [NOBODY] }))).toBe(true);
    expect(matches({ ...facts, assignees: [] }, pick({ assignees: ["alaa"] }))).toBe(false);
  });
});
