import { afterEach, expect, test, vi } from "vitest";
import { saveTodoComposer, todoComposerDraft, type TodoComposerDraft } from "./todo-composer-client";

const draft: TodoComposerDraft = {
  kind: "todo-composer", todo: "c0762fba-56b4-4f4f-9ada-ae9915650cf0", mode: "comment", text: "Draft text",
};
const errors = { authentication: "sign in", rejected: "rejected" };

afterEach(() => vi.unstubAllGlobals());

test("recovers the exact composer content and mode", () => {
  expect(todoComposerDraft(draft)).toEqual(draft);
  expect(todoComposerDraft({ ...draft, mode: "invalid" })).toBeNull();
});

test.each(["comment", "todo", "note"] as const)("sends a %s draft with the appropriate fields", async (mode) => {
  const fetch = vi.fn().mockResolvedValue(Response.json({}));
  vi.stubGlobal("fetch", fetch);
  expect(await saveTodoComposer({ ...draft, mode }, "token", "en", errors)).toEqual({ status: "succeeded", value: undefined });
  const [path, request] = fetch.mock.calls[0];
  expect(path).toContain(mode === "comment" ? "/comments" : "/subtasks");
  expect(request.credentials).toBe("same-origin");
  expect(request.body.get(mode === "comment" ? "body" : "title")).toBe("Draft text");
  if (mode !== "comment") expect(request.body.get("kind")).toBe(mode);
});

test("keeps an uncertain result distinct from a definite validation error", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValueOnce(Response.json({ error: "Invalid" }));
  vi.stubGlobal("fetch", fetch);
  expect(await saveTodoComposer(draft, "token", "en", errors)).toEqual({ status: "unknown" });
  expect(await saveTodoComposer(draft, "token", "en", errors)).toEqual({ status: "failed", error: "Invalid" });
});
