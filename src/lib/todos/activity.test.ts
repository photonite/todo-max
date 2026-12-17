import { describe, expect, test } from "vitest";
import { changedText as changed, hasEarlierText, sentence as say, sharingWarning as warn, type ActivityKind, type ActivityRow } from "./activity";
import { translatorFor } from "@/i18n/translate";

const T = translatorFor("en", "activity");
const sentence = (r: ActivityRow, viewer: string) => say(r, viewer, T);
const changedText = (r: ActivityRow) => changed(r, T);
const sharingWarning = (earlier: boolean) => warn(earlier, T);

const row = (kind: ActivityKind, over: Partial<ActivityRow> = {}): ActivityRow => ({
  id: 1, kind, actor_id: "alaa", actor_name: "Alaa", subject_id: null, subject_name: null,
  previous: null, next: null, created_at: "2026-12-16T10:00:00Z", todo_invites: null, ...over,
});

describe("sentence", () => {
  test.each<[ActivityKind, string]>([
    ["created", "created this"],
    ["renamed", "renamed this"],
    ["description", "edited the description"],
    ["started", "started this"],
    ["done", "marked this done"],
    ["reopened", "reopened this"],
    ["undone", "undid marking this done"],
    ["accepted", "accepted the invite"],
    ["joined", "joined with the link"],
    ["left", "left"],
    ["link_on", "turned on the invite link"],
    ["link_replaced", "replaced the invite link"],
    ["link_off", "turned off the invite link"],
  ])("%s", (kind, rest) => {
    expect(sentence(row(kind), "alaa")).toBe(`You ${rest}`);
    expect(sentence(row(kind), "sam")).toBe(`Alaa ${rest}`);
  });

  test("due date set, changed and cleared", () => {
    expect(sentence(row("due_date", { next: "2026-12-18" }), "sam")).toBe("Alaa set the due date to 18 Dec 2026");
    expect(sentence(row("due_date", { previous: "2026-12-18", next: "2027-01-02" }), "sam")).toBe("Alaa changed the due date to 2 Jan 2027");
    expect(sentence(row("due_date", { previous: "2026-12-18" }), "alaa")).toBe("You removed the due date");
  });

  test("a removal names the person, or says you", () => {
    const r = row("removed", { subject_id: "sam", subject_name: "Sam" });
    expect(sentence(r, "alaa")).toBe("You removed Sam");
    expect(sentence(r, "mia")).toBe("Alaa removed Sam");
    expect(sentence(r, "sam")).toBe("Alaa removed you");
  });

  const invite = { todo_invites: { invited_email: "mia@example.com" } };

  test("invite entries show the address when the owner's query returned it", () => {
    expect(sentence(row("invited", invite), "alaa")).toBe("You invited mia@example.com");
    expect(sentence(row("withdrew", invite), "alaa")).toBe("You withdrew the invite to mia@example.com");
    expect(sentence(row("declined", { ...invite, actor_id: null, actor_name: null }), "alaa")).toBe("The invite to mia@example.com was declined");
  });

  test("and say nothing about who when it didn't", () => {
    expect(sentence(row("invited"), "sam")).toBe("Alaa invited someone");
    expect(sentence(row("withdrew"), "sam")).toBe("Alaa withdrew an invite");
    expect(sentence(row("declined", { actor_id: null, actor_name: null }), "sam")).toBe("An invite was declined");
  });

  test("an entry with no name", () => {
    expect(sentence(row("done", { actor_id: null, actor_name: null }), "sam")).toBe("Someone marked this done");
  });
});

test("changedText is for renames and description edits", () => {
  expect(changedText(row("renamed", { previous: "Trip", next: "The trip" }))).toEqual({ previous: "Trip", next: "The trip" });
  expect(changedText(row("description", { next: "beach" }))).toEqual({ previous: "(empty)", next: "beach" });
  expect(changedText(row("due_date", { next: "2026-12-18" }))).toBeNull();
});

test("hasEarlierText", () => {
  expect(hasEarlierText([row("created"), row("done")])).toBe(false);
  expect(hasEarlierText([row("renamed")])).toBe(true);
  expect(hasEarlierText([row("description")])).toBe(true);
});

describe("subtasks and assignment", () => {
  test.each<[ActivityKind, string]>([
    ["subtask_added", "Alaa added “book flights”"],
    ["subtask_done", "Alaa finished “book flights”"],
    ["subtask_reopened", "Alaa reopened “book flights”"],
    ["subtask_deleted", "Alaa deleted “book flights”"],
  ])("%s", (kind, text) => {
    expect(sentence(row(kind, { next: "book flights" }), "sam")).toBe(text);
    expect(sentence(row(kind, { next: "book flights" }), "alaa")).toBe(text.replace("Alaa", "You"));
    expect(changedText(row(kind, { next: "book flights" }))).toBeNull();
  });

  test.each<[ActivityKind, Partial<ActivityRow>, string, string]>([
    ["assigned", { subject_id: "alaa", subject_name: "Alaa" }, "sam", "Alaa took this"],
    ["assigned", { subject_id: "alaa", subject_name: "Alaa" }, "alaa", "You took this"],
    ["assigned", { subject_id: "mia", subject_name: "Mia" }, "sam", "Alaa gave this to Mia"],
    ["assigned", { subject_id: "mia", subject_name: "Mia" }, "mia", "Alaa gave this to you"],
    ["assigned", { subject_id: "mia", subject_name: "Mia" }, "alaa", "You gave this to Mia"],
    ["unassigned", { subject_id: "alaa", subject_name: "Alaa" }, "sam", "Alaa dropped this"],
    ["unassigned", { subject_id: "mia", subject_name: "Mia" }, "sam", "Alaa took this off Mia"],
    ["unassigned", { subject_id: "mia", subject_name: "Mia" }, "mia", "Alaa took this off you"],
  ])("%s %o seen by %s", (kind, over, viewer, text) => {
    expect(sentence(row(kind, over), viewer)).toBe(text);
  });
});

describe("sharingWarning", () => {
  test("always says what a new person will see", () => {
    expect(sharingWarning(false)).toContain("including subtasks added later");
    expect(sharingWarning(false)).not.toContain("deleted text");
  });
  test("mentions past edits when there are some", () => {
    expect(sharingWarning(true)).toContain("past edits and deleted text");
  });
});

describe("attachments", () => {
  test.each<[ActivityKind, string | null, string, string]>([
    ["attached", "Budget", "sam", "Alaa attached “Budget”"],
    ["attached", "Budget", "alaa", "You attached “Budget”"],
    ["attached", null, "sam", "Alaa attached a file"],
    ["detached", null, "sam", "Alaa removed an attachment"],
    ["detached", null, "alaa", "You removed an attachment"],
  ])("%s %s seen by %s", (kind, next, viewer, text) => {
    expect(sentence(row(kind, { next }), viewer)).toBe(text);
  });
});

test("Spanish says what you did differently from what someone else did", () => {
  const es = translatorFor("es", "activity");
  expect(say(row("created"), "alaa", es)).toBe("Creaste esta tarea");
  expect(say(row("created"), "sam", es)).toBe("Alaa creó esta tarea");
});
