import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const rpc = vi.fn();
const sendMail = vi.fn();
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc }) }));
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));

import { POST } from "./route";

const call = (authorization?: string) =>
  POST(new Request("http://app/api/notifications/send", { method: "POST", headers: authorization ? { authorization } : {} }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("NOTIFICATIONS_SECRET", "s3cret");
  vi.stubEnv("SMTP_URL", "smtp://127.0.0.1:1025");
  vi.stubEnv("MAIL_FROM", "todo-max@localhost");
  vi.stubEnv("APP_URL", "http://localhost:3000");
  vi.stubEnv("SUPABASE_SECRET_KEY", "key");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://db");
  rpc.mockImplementation(async (fn: string) =>
    fn === "claim_due_emails"
      ? { data: [{ id: 7, kind: "done_by_recipient", actor_name: "Sam", todo_title: "flights", email: "a@b.test" }], error: null }
      : { error: null },
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("authorization", () => {
  test.each([undefined, "", "s3cret", "Bearer ", "Bearer wrong", "Bearer s3cret2"])("refuses %j", async (header) => {
    expect((await call(header)).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });
  test("refuses everything when no secret is configured", async () => {
    vi.stubEnv("NOTIFICATIONS_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
  });
});

test("sends what it claims and responds with counts only", async () => {
  const response = await call("Bearer s3cret");
  expect(await response.json()).toEqual({ sent: 1, failed: 0 });
  expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: "a@b.test" }));
  expect(rpc).toHaveBeenCalledWith("mark_email_sent", { p_id: 7 });
});

test("an SMTP failure leaves the row retryable", async () => {
  sendMail.mockRejectedValue(new Error("connection refused"));
  expect(await (await call("Bearer s3cret")).json()).toEqual({ sent: 0, failed: 1 });
  expect(rpc).toHaveBeenCalledWith("mark_email_failed", { p_id: 7 });
  expect(rpc).not.toHaveBeenCalledWith("mark_email_sent", expect.anything());
});

test("with SMTP_URL unset nothing is claimed or sent", async () => {
  vi.stubEnv("SMTP_URL", "");
  expect(await (await call("Bearer s3cret")).json()).toEqual({ sent: 0, failed: 0 });
  expect(rpc).not.toHaveBeenCalled();
  expect(sendMail).not.toHaveBeenCalled();
});
