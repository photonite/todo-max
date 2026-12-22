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
  expect(await sendBoardDelete("b1", false, null, "token", "en", errors)).toEqual({ status: "succeeded", value: "/" });
  expect(fetch.mock.calls[0][0]).toBe("/api/form-saves/boards/b1/delete");
  expect(await sendBoardDelete("b2", true, { choice: "board", board: "home", name: "" }, "token", "en", errors)).toEqual({ status: "succeeded", value: "/" });
  expect(fetch.mock.calls[1][0]).toBe("/api/form-saves/boards/b2/delete-shared");
  // A shared board's delete says what to do with the deleter's cards.
  const sent = fetch.mock.calls[1][1].body as FormData;
  expect([sent.get("choice"), sent.get("board")]).toEqual(["board", "home"]);
});

test("treats missing destination or server error as unknown", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(new Response("{}", { status: 500 }))
    .mockResolvedValueOnce(new Response("{}", { status: 403 }))
    .mockResolvedValueOnce(new Response("{}", { status: 401 })));
  expect(await sendBoardDelete("b1", false, null, "t", "en", errors)).toEqual({ status: "unknown" });
  expect(await sendBoardDelete("b1", false, null, "t", "en", errors)).toEqual({ status: "unknown" });
  expect(await sendBoardDelete("b1", false, null, "t", "en", errors)).toEqual({ status: "failed", error: "no" });
  expect(await sendBoardDelete("b1", false, null, "t", "en", errors)).toEqual({ status: "failed", error: "sign in" });
});

test("makes the new board a shared board's cards are taken to first, once", async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ id: "made" }))
    .mockResolvedValueOnce(new Response("{}", { status: 503 }))
    .mockResolvedValueOnce(Response.json({ destination: "/" }));
  vi.stubGlobal("fetch", fetch);
  const made = { current: null as string | null };
  const choice = { choice: "board", board: "new", name: "Plans" };
  expect(await sendBoardDelete("b2", true, choice, "t", "en", errors, made)).toEqual({ status: "unknown" });
  expect(fetch.mock.calls[0][0]).toBe("/api/form-saves/boards");
  expect((fetch.mock.calls[0][1].body as FormData).get("name")).toBe("Plans");
  // A retry after an uncertain delete goes to the board already made.
  expect(await sendBoardDelete("b2", true, choice, "t", "en", errors, made)).toEqual({ status: "succeeded", value: "/" });
  expect(fetch).toHaveBeenCalledTimes(3);
  expect((fetch.mock.calls[2][1].body as FormData).get("board")).toBe("made");
});

test("a refused new board stops the delete", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ error: "taken" }));
  vi.stubGlobal("fetch", fetch);
  expect(await sendBoardDelete("b2", true, { choice: "board", board: "new", name: "Home" }, "t", "en", errors)).toEqual({ status: "failed", error: "taken" });
  expect(fetch).toHaveBeenCalledTimes(1);
});
