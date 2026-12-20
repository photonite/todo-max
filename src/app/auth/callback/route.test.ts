import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  exchange: vi.fn().mockResolvedValue({ error: null }),
  createServerClient: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({ createServerClient: mocks.createServerClient }));
vi.mock("next/cache", () => ({ io: vi.fn() }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [],
    set: vi.fn(),
  }),
}));
vi.mock("@/lib/supabase/env", () => ({
  supabaseUrl: "https://example.supabase.co",
  supabaseKey: "test-key",
}));

import { GET } from "./route";

it("exchanges an OAuth code and returns to an invitation using the existing cookie store", async () => {
  mocks.createServerClient.mockReturnValue({ auth: { exchangeCodeForSession: mocks.exchange } });
  const path = `/board-invite/${"a".repeat(43)}`;
  const request = new NextRequest("https://example.test/auth/callback?code=example", {
    headers: { cookie: `todo-max-return-to=${path}` },
  });
  const response = await GET(request);
  expect(mocks.createServerClient).toHaveBeenCalledWith(
    "https://example.supabase.co", "test-key",
    expect.objectContaining({ cookies: expect.objectContaining({ getAll: expect.any(Function), setAll: expect.any(Function) }) }),
  );
  expect(mocks.exchange).toHaveBeenCalledWith("example");
  expect(response.headers.get("location")).toBe(`https://example.test${path}`);
});
