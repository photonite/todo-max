import { afterEach, expect, test, vi } from "vitest";
import { postTrackedSave } from "./client-request";

afterEach(() => vi.unstubAllGlobals());

test("sends a single bearer-authenticated same-origin request without following redirects", async () => {
  const fetch = vi.fn(async () => new Response("{}"));
  vi.stubGlobal("fetch", fetch);
  const body = new FormData();
  body.set("title", "Draft");
  await postTrackedSave("/api/form-saves/todos", "access-token", "es", body);
  expect(fetch).toHaveBeenCalledOnce();
  expect(fetch).toHaveBeenCalledWith("/api/form-saves/todos", {
    method: "POST",
    credentials: "same-origin",
    redirect: "error",
    cache: "no-store",
    headers: { authorization: "Bearer access-token", "x-form-locale": "es" },
    body,
  });
});

test.each([
  "https://other.example/api/form-saves/todos",
  "//other.example/api/form-saves/todos",
  "/api/form-saves/../account/sign-out",
  "/api/form-saves/todos?next=other",
  "/api/form-saves/todos\\other",
])("never sends a token to an invalid path: %s", (path) => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect(() => postTrackedSave(path, "access-token", "en", new FormData())).toThrow("Invalid tracked save path.");
  expect(fetch).not.toHaveBeenCalled();
});

test("does not retry a request after a connection failure", async () => {
  const fetch = vi.fn(async () => { throw new Error("Connection lost"); });
  vi.stubGlobal("fetch", fetch);
  await expect(postTrackedSave("/api/form-saves/todos", "access-token", "en", new FormData())).rejects.toThrow("Connection lost");
  expect(fetch).toHaveBeenCalledOnce();
});
