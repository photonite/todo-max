import { describe, expect, test } from "vitest";
import { describeNotification, type NotificationKind } from "./copy";
import { renderEmail } from "./email";

const kinds: [NotificationKind, string][] = [
  ["accepted", "Sam joined “book the flights”"],
  ["invite_declined", "Sam declined your invite to “book the flights”"],
  ["started", "Sam started working on “book the flights”"],
  ["done_by_recipient", "Sam finished “book the flights”"],
  ["reopened_by_recipient", "Sam reopened “book the flights”"],
  ["done_by_owner", "Sam marked “book the flights” as done"],
  ["reopened_by_owner", "Sam reopened “book the flights”"],
  ["revoked", "Sam stopped sharing “book the flights” with you"],
  ["deleted", "Sam deleted “book the flights”"],
  ["subtask_added", "Sam added the subtask “book the flights”"],
  ["assigned", "Sam gave you “book the flights”"],
  ["attached", "Sam attached a file to “book the flights”"],
];

test.each(kinds)("copy for %s", (kind, expected) => {
  expect(describeNotification({ kind, actor_name: "Sam", todo_title: "book the flights" })).toBe(expected);
});

describe.each(["invite_declined", "done_by_recipient", "reopened_by_owner", "done_by_owner", "assigned"] as const)("email for %s", (kind) => {
  const n = { kind, actor_name: "Sam", todo_id: "todo-1", todo_title: "book the flights" };

  test("contains the actor, title and app link", () => {
    const mail = renderEmail(n, "http://localhost:3100");
    for (const part of [mail.text, mail.html]) {
      expect(part).toContain("Sam");
      expect(part).toContain("book the flights");
      expect(part).toContain("http://localhost:3100/t/todo-1");
    }
  });

  test("escapes HTML in titles and names", () => {
    const mail = renderEmail({ kind, todo_id: "todo-1", actor_name: "<b>Sam</b>", todo_title: '<img src=x onerror="alert(1)">' }, "http://x");
    expect(mail.html).not.toContain("<img");
    expect(mail.html).not.toContain("<b>");
    expect(mail.html).toContain("&lt;img");
  });

  test("keeps line breaks out of the subject", () => {
    expect(renderEmail({ ...n, todo_title: "a\r\nBcc: x@evil.test" }, "http://x").subject).not.toMatch(/[\r\n]/);
  });

  test("never includes a description, even if one is passed in", () => {
    const withDescription = { ...n, description: "the door code is 4912" };
    expect(JSON.stringify(renderEmail(withDescription, "http://x"))).not.toContain("4912");
  });
});

describe("comment notifications", () => {
  const line = (count: number, names: string[]) =>
    renderEmail({ kind: "commented", actor_name: names.at(-1)!, actor_names: names, comment_count: count, todo_title: "trip", todo_id: "t1" }, "http://app").subject;
  test.each([
    [1, ["Sam"], "Sam commented on “trip”"],
    [2, ["Sam"], "Sam left 2 comments on “trip”"],
    [3, ["Sam", "Mia"], "Sam and Mia left 3 comments on “trip”"],
    [4, ["Sam", "Mia", "Jo"], "Sam and 2 others left 4 comments on “trip”"],
    [1, ["Sam", "Mia"], "Mia commented on “trip”"],
  ])("%i from %j", (count, names, expected) => {
    expect(line(count, names)).toBe(expected);
  });
});
