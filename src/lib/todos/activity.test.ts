import { describe, expect, test } from "vitest";
import { changedText, hasEarlierText, sentence, type ActivityKind, type ActivityRow } from "./activity";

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
