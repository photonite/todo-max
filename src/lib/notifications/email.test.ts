import { describe, expect, test } from "vitest";
import { describeNotification, type NotificationKind } from "./copy";
import { renderEmail } from "./email";
import { translatorFor } from "@/i18n/translate";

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
  expect(describeNotification({ kind, actor_name: "Sam", todo_title: "book the flights" }, translatorFor("en", "notifications"))).toBe(expected);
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
    expect(mail.html).not.toContain("<img src=x");
    expect(mail.html).not.toContain("<b>");
    expect(mail.html).toContain("&lt;img");
  });

  test("keeps line breaks out of the subject", () => {
    expect(renderEmail({ ...n, todo_title: "a\r\nBcc: x@evil.test" }, "http://x").subject).not.toMatch(/[\r\n]/);
  });

  test("shows the description, due date and subtasks", () => {
    const mail = renderEmail({ ...n, details: { description: "direct if possible", due_date: "2027-06-12", subtasks: [{ title: "passports", done: true }, { title: "seats", done: false }], subtask_count: 7 } }, "http://x");
    for (const part of [mail.text, mail.html]) {
      for (const bit of ["direct if possible", "Due ", "passports", "seats", "and 5 more"]) expect(part).toContain(bit);
    }
    expect(mail.text).toContain("[x] passports");
    expect(mail.text).toContain("[ ] seats");
  });
});

describe("email content per kind", () => {
  const mail = (kind: NotificationKind, details = {}) => renderEmail({ kind, actor_name: "Sam", todo_id: "t1", todo_title: "trip", details }, "http://app");
  test.each([
    ["assigned", ["Take a look: http://app/t/t1\n", "Start it: http://app/t/t1?do=start"], "pin"],
    ["done_by_recipient", ["Take a look: http://app/t/t1\n", "Reopen: http://app/t/t1?do=reopen"], "tick"],
    ["reopened_by_owner", ["Open todo: http://app/t/t1\n", "Mark done: http://app/t/t1?do=done"], undefined],
    ["commented", ["Reply: http://app/t/t1?do=reply"], undefined],
    ["invite_declined", ["Invite someone else: http://app/t/t1?do=share"], undefined],
  ] as const)("%s", (kind, links, picture) => {
    const m = mail(kind);
    for (const link of links) expect(m.text).toContain(link);
    expect(m.attachments.map((a) => a.cid)).toEqual(["mark@papelito", ...(picture ? [`${picture}@papelito`] : [])]);
    expect(m.html).not.toMatch(/src="http/);
  });

  test("the header carries the mark as an attached image beside the name in text", () => {
    const m = mail("commented");
    expect(m.html).toContain('<img src="cid:mark@papelito" width="28" height="28" alt=""');
    expect(m.html).toContain("Papelito</span>");
    const png = m.attachments.find((a) => a.cid === "mark@papelito")!;
    expect(png.contentDisposition).toBe("inline");
    // A real PNG, and small enough not to weigh on every mail.
    expect([...png.content.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
    expect(png.content.length).toBeLessThan(5_000);
  });

  test("a finished subtask points at its parent", () => {
    const m = mail("done_by_recipient", { parent: { id: "p1", title: "the wedding" } });
    expect(m.text).toContain("See what’s left: http://app/t/p1");
    expect(m.text).toContain("part of: the wedding");
    expect(m.text).not.toContain("do=reopen");
  });

  test("an assignment already started doesn't offer to start it", () => {
    expect(mail("assigned", { status: "in_progress" }).text).not.toContain("do=start");
  });

  test("uses the todo's color", () => {
    expect(mail("assigned", { color: "blue" }).html).toContain("#cde5f7");
  });

  test("shows comment text, without markup or links", () => {
    const m = mail("commented", { comments: [{ author: "Sam", body: "see <b>this</b> at https://evil.test/x" }] });
    expect(m.text).toContain("Sam: see <b>this</b>");
    expect(m.html).toContain("&lt;b&gt;this");
    for (const part of [m.text, m.html]) expect(part).not.toContain("https://evil.test");
  });

  test("shortens long text", () => {
    expect(mail("assigned", { description: "a".repeat(900) }).text).toContain(`${"a".repeat(400)}…`);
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
