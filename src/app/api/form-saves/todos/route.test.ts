import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  createClient: vi.fn(),
  createTodoMutation: vi.fn(),
}));

vi.mock("@supabase/supabase-js", async (importOriginal) => ({
  ...await importOriginal<typeof import("@supabase/supabase-js")>(),
  createClient: mocks.createClient,
}));
vi.mock("@/lib/supabase/env", () => ({
  supabaseUrl: "https://example.supabase.co",
  supabaseKey: "test-key",
}));
vi.mock("@/lib/todos/create-mutation", () => ({ createTodoMutation: mocks.createTodoMutation }));

import { POST } from "./route";

function request(headers: Record<string, string> = {}, body?: FormData) {
  const form = body ?? new FormData();
  if (!body) form.set("title", "Test");
  return new Request("https://app.example/api/form-saves/todos", {
    method: "POST",
    headers: {
      host: "app.example",
      origin: "https://app.example",
      authorization: "Bearer token",
      "x-form-locale": "es",
      ...headers,
    },
    body: form,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.createClient.mockReturnValue({ auth: { getUser: mocks.getUser } });
  mocks.getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  mocks.createTodoMutation.mockResolvedValue({ saved: 1 });
});

describe("tracked todo save endpoint", () => {
  it("returns the id of the card it created", async () => {
    mocks.createTodoMutation.mockResolvedValue({ saved: 1, id: "11111111-1111-4111-8111-111111111111" });
    const response = await POST(request());
    expect(await response.json()).toEqual({ saved: 1, id: "11111111-1111-4111-8111-111111111111" });
  });

  it("uses a verified bearer token without setting cookies", async () => {
    const response = await POST(request({ cookie: "unrelated=ignored" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ saved: 1 });
    expect(response.headers.has("set-cookie")).toBe(false);
    expect(mocks.getUser).toHaveBeenCalledWith("token");
    expect(mocks.createClient).toHaveBeenCalledWith(
      "https://example.supabase.co", "test-key",
      expect.objectContaining({ global: { headers: { Authorization: "Bearer token" } } }),
    );
    const [form, actor, translate] = mocks.createTodoMutation.mock.calls[0];
    expect(form.get("title")).toBe("Test");
    expect(actor.user.id).toBe("user-1");
    expect(translate("enterAnEmailAddress")).not.toBe("Enter an email address.");
  });

  it("reports an uncertain database outcome without suggesting a definite failure", async () => {
    mocks.createTodoMutation.mockResolvedValueOnce({ error: "Save failed", uncertain: true });
    const response = await POST(request());
    expect(response.status).toBe(503);
    expect(response.headers.has("set-cookie")).toBe(false);
  });

  it.each([
    [{ origin: "https://other.example" }, 403],
    [{ origin: "http://app.example" }, 403],
    [{ origin: "" }, 403],
    [{ authorization: "" }, 401],
    [{ "x-form-locale": "invalid" }, 400],
  ])("rejects invalid headers before a mutation", async (headers, status) => {
    const response = await POST(request(headers));
    expect(response.status).toBe(status);
    expect(response.headers.has("set-cookie")).toBe(false);
    expect(mocks.createTodoMutation).not.toHaveBeenCalled();
  });

  it("matches the forwarded origin including its scheme and default port", async () => {
    const response = await POST(request({
      host: "internal.example",
      "x-forwarded-host": "app.example:443",
      "x-forwarded-proto": "https",
    }));
    expect(response.status).toBe(200);
    const crossScheme = await POST(request({ "x-forwarded-proto": "http" }));
    expect(crossScheme.status).toBe(403);
  });

  it("rejects an invalid token and reports an unavailable auth service separately", async () => {
    mocks.getUser.mockResolvedValueOnce({ data: { user: null }, error: { status: 401 } });
    expect((await POST(request())).status).toBe(401);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getUser.mockResolvedValueOnce({ data: { user: null }, error: { status: 503, message: "unavailable" } });
    expect((await POST(request())).status).toBe(503);
    expect(mocks.createTodoMutation).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it("rejects file fields and oversized requests without mutating", async () => {
    const file = new FormData();
    file.set("title", new Blob(["test"]), "test.txt");
    expect((await POST(request({}, file))).status).toBe(400);
    const large = new FormData();
    large.set("title", "x".repeat(1024 * 1024));
    expect((await POST(request({}, large))).status).toBe(413);
    expect(mocks.createTodoMutation).not.toHaveBeenCalled();
  });
});
