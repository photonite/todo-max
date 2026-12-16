import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const sendMail = vi.fn();
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));

import { renderInviteEmail, sendInviteEmail } from "./invite-email";

describe("renderInviteEmail", () => {
  test("has the sender's name and the link", () => {
    const mail = renderInviteEmail("Alice", "https://todo.test/s/abc");
    expect(mail.subject).toBe("Alice invited you to a todo on todo-max");
    expect(mail.text).toContain("https://todo.test/s/abc");
    expect(mail.html).toContain('href="https://todo.test/s/abc"');
  });

  test("escapes the name in HTML", () => {
    const mail = renderInviteEmail('<img src=x onerror="1">', "https://todo.test/s/abc");
    expect(mail.html).not.toContain("<img");
    expect(mail.html).toContain("&lt;img");
  });

  test("strips line breaks and caps the length of the name", () => {
    const mail = renderInviteEmail(`Eve\r\nBcc: x@y.z ${"a".repeat(500)}`, "https://todo.test/s/abc");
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
    rpc.mockResolvedValue({ data: { status: "send", email: "sam@x.test", sender: "Alice" }, error: null });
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

  test("a database error is reported as failed", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "down" } });
    expect(await send()).toBe("failed");
  });

  test("a mail server error is reported as failed", async () => {
    sendMail.mockRejectedValue(new Error("ECONNREFUSED"));
    expect(await send()).toBe("failed");
  });
});
