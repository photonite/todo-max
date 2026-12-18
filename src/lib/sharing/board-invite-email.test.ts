import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const sendMail = vi.fn();
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));

import { renderBoardInviteEmail, sendBoardInviteEmail } from "./board-invite-email";

describe("board invitation email", () => {
  const rpc = vi.fn();
  const client = { rpc } as unknown as Parameters<typeof sendBoardInviteEmail>[0];

  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("SMTP_URL", "smtp://mail.test:25");
    vi.stubEnv("MAIL_FROM", "app@todo.test");
    vi.stubEnv("APP_URL", "https://todo.test");
    rpc.mockResolvedValue({ data: { status: "send", email: "sam@example.test", sender: "Alice" }, error: null });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  test("sends the claimed address a board invitation link", async () => {
    expect(await sendBoardInviteEmail(client, "invite-1", "token")).toBe("sent");
    expect(rpc).toHaveBeenCalledWith("claim_board_invite_email", { p_invite_id: "invite-1" });
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      to: "sam@example.test",
      text: expect.stringContaining("https://todo.test/board-invite/token"),
    }));
  });

  test("does not send if the database refuses the claim", async () => {
    rpc.mockResolvedValue({ data: { status: "refused" }, error: null });
    expect(await sendBoardInviteEmail(client, "invite-1", "token")).toBe("failed");
    expect(sendMail).not.toHaveBeenCalled();
  });

  test("reports a delivery error", async () => {
    sendMail.mockRejectedValue(new Error("delivery failed"));
    expect(await sendBoardInviteEmail(client, "invite-1", "token")).toBe("failed");
  });

  test("escapes the sender and keeps line breaks out of the subject", () => {
    const mail = renderBoardInviteEmail('<img src=x>\r\nBcc: spam@example.test', "https://todo.test/board-invite/token");
    expect(mail.html).not.toContain("<img src=x>");
    expect(mail.subject).not.toMatch(/[\r\n]/);
  });
});
