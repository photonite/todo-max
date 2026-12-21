import { afterEach, expect, test, vi } from "vitest";
import { boardOrderScope, sendBoardOrder } from "./board-order-client";

const errors = { authentication: "sign in", rejected: "no" };
afterEach(() => vi.unstubAllGlobals());

test("posts board order JSON to the tracked board order route", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  expect(boardOrderScope).toBe("board-order");
  expect(await sendBoardOrder(["b2", "b1"], "token", "en", errors)).toEqual({ status: "succeeded", value: undefined });
  expect(fetch.mock.calls[0][0]).toBe("/api/form-saves/boards/order");
  expect((fetch.mock.calls[0][1].body as FormData).get("ids")).toBe(JSON.stringify(["b2", "b1"]));
});

test("reports rejected, unreachable, and unauthenticated outcomes", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(new Response("{}", { status: 400 }))
    .mockResolvedValueOnce(new Response("{}", { status: 503 }))
    .mockResolvedValueOnce(new Response("{}", { status: 401 })));
  expect(await sendBoardOrder(["b1"], "t", "en", errors)).toEqual({ status: "failed", error: "no" });
  expect(await sendBoardOrder(["b1"], "t", "en", errors)).toEqual({ status: "unknown" });
  expect(await sendBoardOrder(["b1"], "t", "en", errors)).toEqual({ status: "failed", error: "sign in" });
});
