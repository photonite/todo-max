import { describe, expect, test } from "vitest";
import { changedText as changed, hasEarlierText, sentence as say, sharingWarning as warn, type ActivityKind, type ActivityRow } from "./activity";
import { translatorFor } from "@/i18n/translate";

const T = translatorFor("en", "activity");
const sentence = (r: ActivityRow, viewer: string, invitee?: string) => say(r, viewer, T, "en-GB", false, invitee);
const changedText = (r: ActivityRow) => changed(r, T);
const sharingWarning = (earlier: boolean) => warn(earlier, T);

const row = (kind: ActivityKind, over: Partial<ActivityRow> = {}): ActivityRow => ({
  id: 1, kind, actor_id: "lena", actor_name: "Lena", subject_id: null, subject_name: null,
  previous: null, next: null, created_at: "2026-12-16T10:00:00Z", invite_id: null, ...over,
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
    expect(sentence(row(kind), "lena")).toBe(`You ${rest}`);
    expect(sentence(row(kind), "sam")).toBe(`Lena ${rest}`);
  });

  test("due date set, changed and cleared", () => {
    expect(sentence(row("due_date", { next: "2026-12-18" }), "sam")).toBe("Lena set the due date to 18 Dec 2026");
    expect(sentence(row("due_date", { previous: "2026-12-18", next: "2027-01-02" }), "sam")).toBe("Lena changed the due date to 2 Jan 2027");
    expect(sentence(row("due_date", { previous: "2026-12-18" }), "lena")).toBe("You removed the due date");
  });

  test("a removal names the person, or says you", () => {
    const r = row("removed", { subject_id: "sam", subject_name: "Sam" });
    expect(sentence(r, "lena")).toBe("You removed Sam");
    expect(sentence(r, "mia")).toBe("Lena removed Sam");
    expect(sentence(r, "sam")).toBe("Lena removed you");
  });

  test("invite entries use a name, not an address", () => {
    expect(sentence(row("invited"), "lena", "Mia")).toBe("You invited Mia");
    expect(sentence(row("withdrew"), "lena", "Mia")).toBe("You withdrew the invite to Mia");
    expect(sentence(row("declined", { actor_id: null, actor_name: null }), "lena", "Mia")).toBe("The invite to Mia was declined");
    expect(sentence(row("invited"), "lena", "mia@example.com")).toBe("You invited someone");
    expect(sentence(row("done", { actor_name: "mia@example.com" }), "sam")).toBe("Someone marked this done");
    expect(sentence(row("done", { actor_name: "Mia <mia@example.com>" }), "sam")).toBe("Someone marked this done");
  });

  test("and say nothing about who when it didn't", () => {
    expect(sentence(row("invited"), "sam")).toBe("Lena invited someone");
    expect(sentence(row("withdrew"), "sam")).toBe("Lena withdrew an invite");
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
    ["subtask_added", "Lena added “book flights”"],
    ["subtask_done", "Lena finished “book flights”"],
    ["subtask_reopened", "Lena reopened “book flights”"],
    ["subtask_deleted", "Lena deleted “book flights”"],
  ])("%s", (kind, text) => {
    expect(sentence(row(kind, { next: "book flights" }), "sam")).toBe(text);
    expect(sentence(row(kind, { next: "book flights" }), "lena")).toBe(text.replace("Lena", "You"));
    expect(changedText(row(kind, { next: "book flights" }))).toBeNull();
  });

  test.each<[ActivityKind, Partial<ActivityRow>, string, string]>([
    ["assigned", { subject_id: "lena", subject_name: "Lena" }, "sam", "Lena took this"],
    ["assigned", { subject_id: "lena", subject_name: "Lena" }, "lena", "You took this"],
    ["assigned", { subject_id: "mia", subject_name: "Mia" }, "sam", "Lena gave this to Mia"],
    ["assigned", { subject_id: "mia", subject_name: "Mia" }, "mia", "Lena gave this to you"],
    ["assigned", { subject_id: "mia", subject_name: "Mia" }, "lena", "You gave this to Mia"],
    ["unassigned", { subject_id: "lena", subject_name: "Lena" }, "sam", "Lena dropped this"],
    ["unassigned", { subject_id: "mia", subject_name: "Mia" }, "sam", "Lena took this off Mia"],
    ["unassigned", { subject_id: "mia", subject_name: "Mia" }, "mia", "Lena took this off you"],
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

describe("kind changes", () => {
  test.each<[string, string, string]>([
    ["note", "sam", "Lena made this a note"],
    ["todo", "lena", "You made this a todo"],
  ])("to %s seen by %s", (next, viewer, text) => {
    expect(sentence(row("kind_changed", { next }), viewer)).toBe(text);
  });
});

describe("attachments", () => {
  test.each<[ActivityKind, string | null, string, string]>([
    ["attached", "Budget", "sam", "Lena attached “Budget”"],
    ["attached", "Budget", "lena", "You attached “Budget”"],
    ["attached", null, "sam", "Lena attached a file"],
    ["detached", null, "sam", "Lena removed an attachment"],
    ["detached", null, "lena", "You removed an attachment"],
  ])("%s %s seen by %s", (kind, next, viewer, text) => {
    expect(sentence(row(kind, { next }), viewer)).toBe(text);
  });
});

test("Spanish says what you did differently from what someone else did", () => {
  const es = translatorFor("es", "activity");
  expect(say(row("created"), "lena", es)).toBe("Creaste este papelito");
  expect(say(row("created"), "sam", es)).toBe("Lena creó este papelito");
});
