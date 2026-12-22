import { afterEach, expect, test, vi } from "vitest";
import { boardCardScope, kindScope, moveBoardScope, sendBoardCard, sendKind, sendPlace } from "./todo-screen-client";

const errors = { authentication: "sign in", rejected: "no" };
afterEach(() => vi.unstubAllGlobals());

test("names scopes after the card and target", () => {
  expect(kindScope("a")).toBe("todo-kind:a");
  expect(moveBoardScope("a", "focus")).toBe("todo-board:a:focus");
  expect(boardCardScope("b", "a")).toBe("board-card:b:a");
});

test("posts kind changes to the tracked kind route", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  expect(await sendKind("t1", "note", "token", "en", errors)).toEqual({ status: "succeeded", value: undefined });
  expect(fetch.mock.calls[0][0]).toBe("/api/form-saves/todos/t1/kind");
  expect((fetch.mock.calls[0][1].body as FormData).get("kind")).toBe("note");
});

test("posts a placement as where it is taken off and where it is put, empty for none", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  expect(await sendPlace("t1", null, "focus", "token", "en", errors)).toEqual({ status: "succeeded", value: undefined });
  expect(fetch.mock.calls[0][0]).toBe("/api/form-saves/todos/t1/board");
  const body = fetch.mock.calls[0][1].body as FormData;
  expect([body.get("from"), body.get("to")]).toEqual(["", "focus"]);
});

test("posts shared board card add and remove", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(new Response("{}", { status: 200 })).mockResolvedValueOnce(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  expect(await sendBoardCard("b1", "t1", "add", "token", "en", errors)).toEqual({ status: "succeeded", value: undefined });
  expect(fetch.mock.calls[0][0]).toBe("/api/form-saves/boards/b1/cards/add");
  expect((fetch.mock.calls[0][1].body as FormData).get("todoId")).toBe("t1");
  expect(await sendBoardCard("b1", "t1", "remove", "token", "en", errors)).toEqual({ status: "succeeded", value: undefined });
  expect(fetch.mock.calls[1][0]).toBe("/api/form-saves/boards/b1/cards/remove");
});

test("reports rejected, unreachable, and unauthenticated outcomes", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(new Response("{}", { status: 400 }))
    .mockResolvedValueOnce(new Response("{}", { status: 500 }))
    .mockResolvedValueOnce(new Response("{}", { status: 401 })));
  expect(await sendKind("t1", "todo", "t", "en", errors)).toEqual({ status: "failed", error: "no" });
  expect(await sendPlace("t1", "b1", null, "t", "en", errors)).toEqual({ status: "unknown" });
  expect(await sendBoardCard("b1", "t1", "add", "t", "en", errors)).toEqual({ status: "failed", error: "sign in" });
});
