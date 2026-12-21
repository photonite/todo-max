import { afterEach, expect, test, vi } from "vitest";
import { boardDeleteScope, sendBoardDelete } from "./board-delete-client";

const errors = { authentication: "sign in", rejected: "no" };
afterEach(() => vi.unstubAllGlobals());

test("posts personal and shared board deletes and reads destination", async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ destination: "/" }))
    .mockResolvedValueOnce(Response.json({ destination: "/" }));
  vi.stubGlobal("fetch", fetch);
  expect(boardDeleteScope("b1")).toBe("board-delete:b1");
  expect(await sendBoardDelete("b1", false, "token", "en", errors)).toEqual({ status: "succeeded", value: "/" });
  expect(fetch.mock.calls[0][0]).toBe("/api/form-saves/boards/b1/delete");
  expect(await sendBoardDelete("b2", true, "token", "en", errors)).toEqual({ status: "succeeded", value: "/" });
  expect(fetch.mock.calls[1][0]).toBe("/api/form-saves/boards/b2/delete-shared");
});

test("treats missing destination or server error as unknown", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(new Response("{}", { status: 500 }))
    .mockResolvedValueOnce(new Response("{}", { status: 403 }))
    .mockResolvedValueOnce(new Response("{}", { status: 401 })));
  expect(await sendBoardDelete("b1", false, "t", "en", errors)).toEqual({ status: "unknown" });
  expect(await sendBoardDelete("b1", false, "t", "en", errors)).toEqual({ status: "unknown" });
  expect(await sendBoardDelete("b1", false, "t", "en", errors)).toEqual({ status: "failed", error: "no" });
  expect(await sendBoardDelete("b1", false, "t", "en", errors)).toEqual({ status: "failed", error: "sign in" });
});
