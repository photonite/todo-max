import { afterEach, expect, test, vi } from "vitest";
import { sendPlaceCards } from "./place-cards-client";

const errors = { authentication: "sign in", rejected: "no" };
afterEach(() => vi.unstubAllGlobals());
const answer = (ids: string[]) => new Response(JSON.stringify({ cards: ids.map((id) => ({ id, outcome: "done", tookOff: true, putOn: true })) }), { status: 200 });

test("posts the cards with where they are taken off and put, empty for none", async () => {
  const fetch = vi.fn().mockResolvedValue(answer(["a", "b"]));
  vi.stubGlobal("fetch", fetch);
  const result = await sendPlaceCards(["a", "b"], null, "focus", "token", "en", errors);
  expect(fetch.mock.calls[0][0]).toBe("/api/form-saves/boards/place-cards");
  const body = fetch.mock.calls[0][1].body as FormData;
  expect([body.get("ids"), body.get("from"), body.get("to")]).toEqual(['["a","b"]', "", "focus"]);
  expect(result).toEqual({ status: "succeeded", value: [{ id: "a", outcome: "done", tookOff: true, putOn: true }, { id: "b", outcome: "done", tookOff: true, putOn: true }] });
});

test("splits more than 200 cards into calls sent in order, and joins their outcomes", async () => {
  const ids = Array.from({ length: 450 }, (_, i) => `c${i}`);
  const fetch = vi.fn((_: string, init: RequestInit) => Promise.resolve(answer(JSON.parse((init.body as FormData).get("ids") as string))));
  vi.stubGlobal("fetch", fetch);
  const result = await sendPlaceCards(ids, "focus", null, "token", "en", errors);
  const sent = fetch.mock.calls.map((c) => JSON.parse((c[1].body as FormData).get("ids") as string) as string[]);
  expect(sent.map((s) => s.length)).toEqual([200, 200, 50]);
  expect(sent.flat()).toEqual(ids);
  expect(result.status === "succeeded" && result.value.map((c) => c.id)).toEqual(ids);
});

test("reports rejected, unreachable and unauthenticated outcomes", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("", { status: 400 })).mockResolvedValueOnce(new Response("", { status: 503 })).mockResolvedValueOnce(new Response("", { status: 401 })));
  expect(await sendPlaceCards(["a"], null, "focus", "t", "en", errors)).toEqual({ status: "failed", error: "no" });
  expect(await sendPlaceCards(["a"], null, "focus", "t", "en", errors)).toEqual({ status: "unknown" });
  expect(await sendPlaceCards(["a"], null, "focus", "t", "en", errors)).toEqual({ status: "failed", error: "sign in" });
});
