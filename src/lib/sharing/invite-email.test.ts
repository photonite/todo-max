import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const sendMail = vi.fn();
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));
const hasAccount = vi.fn();
vi.mock("./invite-has-account", () => ({ inviteHasAccount: (id: string) => hasAccount(id) }));

import { renderInviteEmail, sendInviteEmail } from "./invite-email";

describe("renderInviteEmail", () => {
  const url = "https://todo.test/s/abc";
  const render = (o: Partial<Parameters<typeof renderInviteEmail>[0]> = {}) =>
    renderInviteEmail({ sender: "Alice", title: "book dentist", hasAccount: false, ...o }, url);

  test("has the sender, the title and the link, with the title out of the subject", () => {
    const mail = render();
    expect(mail.subject).toBe("Alice invited you to a todo on Papelito");
    for (const part of [mail.text, mail.html]) {
      expect(part).toContain("book dentist");
      expect(part).toContain(url);
      expect(part).toContain(`${url}?do=decline`);
    }
  });

  test("introduces the app to someone without an account", () => {
    const mail = render();
    expect(mail.text).toContain("boards of sticky notes and todos");
    expect(mail.text).toContain("3. Tick it off");
    expect(mail.text).toContain(`Join Alice: ${url}`);
  });

  test("doesn't to someone with one", () => {
    const mail = render({ hasAccount: true });
    expect(mail.text).not.toContain("boards of sticky notes and todos");
    expect(mail.text).toContain(`Accept: ${url}`);
  });

  test("says when it is a job", () => {
    const mail = render({ assigned: "book flights" });
    expect(mail.text).toContain("Alice has a job for you");
    expect(mail.text).toContain("book flights");
  });

  test("escapes and de-links what the sender wrote", () => {
    const mail = render({ sender: '<img src=x onerror="1">', title: "claim your prize at scam.com" });
    expect(mail.html).not.toContain("<img src=x");
    expect(mail.html).toContain("&lt;img");
    expect(mail.html).not.toContain("scam.com");
    expect(mail.text).not.toContain("scam.com");
  });

  test("strips line breaks and caps the length of the name", () => {
    const mail = render({ sender: `Eve\r\nBcc: x@y.z ${"a".repeat(500)}` });
    expect(mail.subject).not.toMatch(/[\r\n]/);
    expect(mail.subject.length).toBeLessThan(130);
  });
});

describe("sendInviteEmail", () => {
  const rpc = vi.fn();
  const client = { rpc } as unknown as Parameters<typeof sendInviteEmail>[0];
  const send = () => sendInviteEmail(client, "invite-1", "tok");

  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("SMTP_URL", "smtp://mail.test:25");
    vi.stubEnv("MAIL_FROM", "app@todo.test");
    vi.stubEnv("APP_URL", "https://todo.test");
    rpc.mockResolvedValue({ data: { status: "send", email: "sam@x.test", sender: "Alice", title: "book dentist" }, error: null });
  });
  afterEach(() => vi.unstubAllEnvs());

  test("sends to the address the database returns, linking to APP_URL", async () => {
    expect(await send()).toBe("sent");
    expect(rpc).toHaveBeenCalledWith("claim_invite_email", { p_invite_id: "invite-1" });
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: "sam@x.test", from: "app@todo.test", text: expect.stringContaining("https://todo.test/s/tok"),
    }));
  });

  test.each(["SMTP_URL", "MAIL_FROM", "APP_URL"])("without %s nothing is claimed or sent", async (name) => {
    vi.stubEnv(name, "");
    expect(await send()).toBe("unconfigured");
    expect(rpc).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });

  test.each([["limited", "limited"], ["refused", "failed"]])("%s sends nothing", async (status, outcome) => {
    rpc.mockResolvedValue({ data: { status }, error: null });
    expect(await send()).toBe(outcome);
    expect(sendMail).not.toHaveBeenCalled();
  });

  test.each([true, false])("the outcome is the same whether or not they have an account (%s)", async (known) => {
    hasAccount.mockResolvedValue(known);
    expect(await send()).toBe("sent");
    expect(hasAccount).toHaveBeenCalledWith("invite-1");
  });

  test("a database error is reported as failed", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "down" } });
    expect(await send()).toBe("failed");
  });

  test("a mail server error is reported as failed", async () => {
    sendMail.mockRejectedValue(new Error("ECONNREFUSED"));
    expect(await send()).toBe("failed");
  });
});
