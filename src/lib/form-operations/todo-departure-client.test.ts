import { afterEach, expect, test, vi } from "vitest";
import { departureScope, sendDeparture, sendDepartureDestination } from "./todo-departure-client";

const errors = { authentication: "sign in", rejected: "no" };
afterEach(() => vi.unstubAllGlobals());

test("names the scope after the kind and the note", () => {
  expect(departureScope("delete", "a")).toBe("todo-delete:a");
  expect(departureScope("leave", "a")).toBe("todo-leave:a");
});

test("posts to the tracked delete route and succeeds", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  const id = "11111111-1111-4111-8111-111111111111";
  expect(await sendDeparture("delete", id, "token", "en", errors)).toEqual({ status: "succeeded", value: undefined });
  expect(fetch.mock.calls[0][0]).toBe(`/api/form-saves/todos/${id}/delete`);
  expect(fetch.mock.calls[0][1].keepalive).toBeUndefined();
});

test("asks for the request to outlive a closing page", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetch);
  await sendDeparture("leave", "22222222-2222-4222-8222-222222222222", "token", "en", errors, true);
  expect(fetch.mock.calls[0][1].keepalive).toBe(true);
});

test("reports a rejected or unreachable request", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("{}", { status: 403 })).mockResolvedValueOnce(new Response("{}", { status: 500 })).mockResolvedValueOnce(new Response("{}", { status: 401 })));
  expect(await sendDeparture("delete", "a", "t", "en", errors)).toEqual({ status: "failed", error: "no" });
  expect(await sendDeparture("delete", "a", "t", "en", errors)).toEqual({ status: "unknown" });
  expect(await sendDeparture("delete", "a", "t", "en", errors)).toEqual({ status: "failed", error: "sign in" });
});

test("reads the destination returned by delete or leave", async () => {
  vi.stubGlobal("fetch", vi.fn()
    .mockResolvedValueOnce(Response.json({ destination: "/" }))
    .mockResolvedValueOnce(Response.json({}))
    .mockResolvedValueOnce(new Response("{}", { status: 403 })));
  expect(await sendDepartureDestination("delete", "a", "t", "en", errors)).toEqual({ status: "succeeded", value: "/" });
  expect(await sendDepartureDestination("leave", "a", "t", "en", errors)).toEqual({ status: "unknown" });
  expect(await sendDepartureDestination("leave", "a", "t", "en", errors)).toEqual({ status: "failed", error: "no" });
});
