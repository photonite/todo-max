import { afterEach, expect, test, vi } from "vitest";
import { boardSettingDraft, boardSettingOrder, saveBoardSetting, type BoardSettingDraft } from "./board-setting-client";

const draft: BoardSettingDraft = { kind: "board-setting", board: "", shared: "false", setting: "color", value: "green" };
const errors = { authentication: "Sign in", rejected: "Rejected" };

afterEach(() => vi.unstubAllGlobals());

test("sends a personal setting with same-origin credentials and accepts a successful response", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json({}));
  vi.stubGlobal("fetch", fetch);
  expect(await saveBoardSetting(draft, "token", "en", errors)).toEqual({ status: "succeeded", value: undefined });
  const [path, options] = fetch.mock.calls[0];
  expect(path).toBe("/api/form-saves/boards/color");
  expect(options?.credentials).toBe("same-origin");
  if (!(options?.body instanceof FormData)) throw new Error("Missing form data.");
  expect(options.body.get("value")).toBe("green");
  expect(boardSettingOrder(draft)).toBe("board:default:color");
});

test("sends shared settings to their scoped endpoint", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json({}));
  vi.stubGlobal("fetch", fetch);
  const shared: BoardSettingDraft = { ...draft, board: "c4f0774a-8f66-4775-ac57-9ca47425c464", shared: "true", setting: "name", value: "Board" };
  expect(await saveBoardSetting(shared, "token", "en", errors)).toEqual({ status: "succeeded", value: undefined });
  const [path, options] = fetch.mock.calls[0];
  expect(path).toContain(`${shared.board}/shared-setting`);
  if (!(options?.body instanceof FormData)) throw new Error("Missing form data.");
  expect(options.body.get("setting")).toBe("name");
});

test("distinguishes rejection, validation errors and uncertain outcomes", async () => {
  for (const [response, expected] of [
    [new Response("", { status: 401 }), { status: "failed", error: "Sign in" }],
    [Response.json({ error: "Duplicate name" }), { status: "failed", error: "Duplicate name" }],
    [new Response("", { status: 500 }), { status: "unknown" }],
    [Response.json({ error: 7 }), { status: "unknown" }],
  ] as const) {
    vi.stubGlobal("fetch", vi.fn(async () => response));
    expect(await saveBoardSetting(draft, "token", "en", errors)).toEqual(expected);
  }
});

test("validates a recoverable choice before it is sent", () => {
  expect(boardSettingDraft(draft)).toEqual(draft);
  expect(boardSettingDraft({ ...draft, value: "invalid" })).toBeNull();
  expect(boardSettingDraft({ ...draft, shared: "true" })).toBeNull();
  expect(boardSettingDraft({ ...draft, board: "../x" })).toBeNull();
});
