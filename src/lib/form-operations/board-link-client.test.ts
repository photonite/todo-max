import { afterEach, expect, test, vi } from "vitest";
import { saveBoardLink } from "./board-link-client";

const board = "c0762fba-56b4-4f4f-9ada-ae9915650cf0";
const errors = { authentication: "sign in", rejected: "rejected", unavailable: "replace the link" };

afterEach(() => vi.unstubAllGlobals());

test("does not retain a generated link when its form has closed", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ path: "/board-invite/secret" })));
  const result = await saveBoardLink(board, false, "token", "en", () => false, () => true, errors);
  expect(result).toEqual({ status: "succeeded", value: undefined, notice: "replace the link" });
  expect(JSON.stringify(result)).not.toContain("secret");
});

test("does not generate a link when the share step is uncertain", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 500 }));
  vi.stubGlobal("fetch", fetch);
  expect(await saveBoardLink(board, true, "token", "en", () => true, () => true, errors)).toEqual({ status: "unknown" });
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("does not generate a link after the initiating account changes", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({}));
  vi.stubGlobal("fetch", fetch);
  expect(await saveBoardLink(board, true, "token", "en", () => false, () => false, errors)).toEqual({ status: "failed", error: "sign in" });
  expect(fetch).toHaveBeenCalledTimes(1);
});
