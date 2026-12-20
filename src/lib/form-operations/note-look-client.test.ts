import { afterEach, expect, test, vi } from "vitest";
import { noteLookOrder, saveNoteLook, type NoteLookDraft } from "./note-look-client";

const todo = "c4f0774a-8f66-4775-ac57-9ca47425c464";
const draft: NoteLookDraft = { todo, setting: "color", value: "pink", board: "" };
const errors = { authentication: "Sign in", rejected: "Rejected" };

afterEach(() => vi.unstubAllGlobals());

test("sends a color or paper to the look route", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json({}));
  vi.stubGlobal("fetch", fetch);
  expect(await saveNoteLook(draft, "token", "en", errors)).toEqual({ status: "succeeded", value: undefined });
  const [path, options] = fetch.mock.calls[0];
  expect(path).toBe(`/api/form-saves/todos/${todo}/look`);
  if (!(options?.body instanceof FormData)) throw new Error("Missing form data.");
  expect(options.body.get("setting")).toBe("color");
  expect(options.body.get("value")).toBe("pink");
});

test("sends a size or frame with its board to its own route", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json({}));
  vi.stubGlobal("fetch", fetch);
  await saveNoteLook({ todo, setting: "frame", value: "", board: "" }, "token", "en", errors);
  expect(fetch.mock.calls[0][0]).toBe(`/api/form-saves/todos/${todo}/frame`);
  const options = fetch.mock.calls[0][1];
  if (!(options?.body instanceof FormData)) throw new Error("Missing form data.");
  expect(options.body.get("board")).toBe("");
  expect(options.body.get("value")).toBe("");
});

test("orders choices per note and setting", () => {
  expect(noteLookOrder(draft)).toBe(`todo:${todo}:look:color`);
  expect(noteLookOrder({ todo, setting: "size" })).not.toBe(noteLookOrder(draft));
});

test("tells rejection, validation errors and uncertain outcomes apart", async () => {
  for (const [response, expected] of [
    [new Response("", { status: 401 }), { status: "failed", error: "Sign in" }],
    [new Response("", { status: 400 }), { status: "failed", error: "Rejected" }],
    [Response.json({ error: "No" }), { status: "failed", error: "No" }],
    [new Response("", { status: 500 }), { status: "unknown" }],
  ] as const) {
    vi.stubGlobal("fetch", vi.fn(async () => response));
    expect(await saveNoteLook(draft, "token", "en", errors)).toEqual(expected);
  }
});
