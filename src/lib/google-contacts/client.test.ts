import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const SAVED = "https://www.googleapis.com/auth/contacts.readonly";
const OTHER = "https://www.googleapis.com/auth/contacts.other.readonly";
let mod: typeof import("./client");
let respond: (config: { callback: (r: object) => void; error_callback: (e: object) => void }) => void;
const init = vi.fn();
const fetchMock = vi.fn();
const json = (results: object[], status = 200) => new Response(JSON.stringify({ results }), { status });
const person = (name: string, email: string) => ({ person: { names: [{ displayName: name }], emailAddresses: [{ value: email }] } });
const grant = (scope: string) => {
  respond = (c) => c.callback({ access_token: "tok", expires_in: 3600, scope });
};
const connect = () => mod.connect("client-1", "alice@x.test");
const search = (signal = new AbortController().signal) => mod.searchContacts("alice@x.test", "sam", signal);

beforeEach(async () => {
  vi.resetModules();
  vi.resetAllMocks();
  init.mockImplementation((config) => ({ requestAccessToken: () => respond(config) }));
  fetchMock.mockImplementation(async () => json([]));
  vi.stubGlobal("window", { google: { accounts: { oauth2: { initTokenClient: init } } } });
  vi.stubGlobal("fetch", fetchMock);
  grant(`${SAVED} ${OTHER}`);
  mod = await import("./client");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("connect", () => {
  test("asks for exactly the two read-only scopes, hinting the signed-in user", async () => {
    await connect();
    expect(init).toHaveBeenCalledWith(expect.objectContaining({ client_id: "client-1", scope: `${SAVED} ${OTHER}`, login_hint: "alice@x.test" }));
    expect(mod.hasAccess("alice@x.test")).toBe(true);
  });

  test("warms up both sources with an empty query", async () => {
    await connect();
    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    expect(urls).toHaveLength(2);
    urls.forEach((url) => expect(new URL(url).searchParams.get("query")).toBe(""));
  });

  test.each([
    ["popup_closed", "declined"],
    ["popup_failed_to_open", "blocked"],
  ])("%s is %s", async (type, reason) => {
    respond = (c) => c.error_callback({ type });
    await expect(connect()).rejects.toMatchObject({ reason });
    expect(mod.hasAccess("alice@x.test")).toBe(false);
  });

  test("denied consent is declined", async () => {
    respond = (c) => c.callback({ error: "access_denied" });
    await expect(connect()).rejects.toMatchObject({ reason: "declined" });
  });

  test("neither scope granted is declined", async () => {
    grant("openid");
    await expect(connect()).rejects.toMatchObject({ reason: "declined" });
  });
});

describe("searchContacts", () => {
  test("combines both sources", async () => {
    await connect();
    fetchMock.mockImplementation(async (url: string) =>
      json(url.includes("otherContacts") ? [person("Sam B", "b@x.test")] : [person("Sam A", "a@x.test")]),
    );
    expect(await search()).toEqual([{ name: "Sam A", email: "a@x.test" }, { name: "Sam B", email: "b@x.test" }]);
  });

  test.each([[SAVED, "people:searchContacts"], [OTHER, "otherContacts:search"]])("with only %s granted, queries only that source", async (scope, path) => {
    grant(scope);
    await connect();
    fetchMock.mockClear();
    await search();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain(path);
  });

  test("sends the token only to Google, in a header", async () => {
    await connect();
    await search();
    for (const [url, options] of fetchMock.mock.calls) {
      expect(new URL(url).origin).toBe("https://people.googleapis.com");
      expect(url).not.toContain("tok");
      expect(options.headers).toEqual({ Authorization: "Bearer tok" });
    }
  });

  test("without access, makes no request", async () => {
    await expect(search()).rejects.toMatchObject({ reason: "expired" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("access ends when the token's lifetime does", async () => {
    vi.useFakeTimers();
    await connect();
    vi.advanceTimersByTime(3600 * 1000);
    expect(mod.hasAccess("alice@x.test")).toBe(false);
  });

  test("access does not carry over to another todo-max user", async () => {
    await connect();
    expect(mod.hasAccess("bob@x.test")).toBe(false);
  });

  test("a 401 drops access", async () => {
    await connect();
    fetchMock.mockImplementation(async () => json([], 401));
    await expect(search()).rejects.toMatchObject({ reason: "expired" });
    expect(mod.hasAccess("alice@x.test")).toBe(false);
  });

  test("an API error from both sources is failed, and keeps access", async () => {
    await connect();
    fetchMock.mockImplementation(async () => json([], 500));
    await expect(search()).rejects.toMatchObject({ reason: "failed" });
    expect(mod.hasAccess("alice@x.test")).toBe(true);
  });

  test("an API error from one source still returns the other's results", async () => {
    await connect();
    fetchMock.mockImplementation(async (url: string) =>
      url.includes("otherContacts") ? json([], 500) : json([person("Sam A", "a@x.test")]),
    );
    expect(await search()).toEqual([{ name: "Sam A", email: "a@x.test" }]);
  });

  test("a superseded query is discarded", async () => {
    await connect();
    const controller = new AbortController();
    fetchMock.mockImplementation(async () => {
      controller.abort();
      return json([person("Stale", "stale@x.test")]);
    });
    await expect(search(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
  });
});
