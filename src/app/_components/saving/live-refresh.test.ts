import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => {
  type Callback = () => void;
  type Effect = () => void | (() => void);
  class Channel {
    subscribed = false;
    callbacks = new Map<string, Callback>();
    on(_event: string, filter: { table: string }, callback: Callback) {
      if (this.subscribed) throw new Error("Cannot add callbacks after subscribing");
      this.callbacks.set(filter.table, callback);
      return this;
    }
    subscribe(callback: (status: string) => void) {
      this.subscribed = true;
      callback("SUBSCRIBED");
      return this;
    }
  }
  const channels = new Map<string, Channel>();
  const client = {
    channel(name: string) {
      if (!channels.has(name)) channels.set(name, new Channel());
      return channels.get(name)!;
    },
    realtime: { setAuth: vi.fn(async () => {}) },
    removeChannel: vi.fn(() => new Promise(() => {})),
  };
  return { channels, client, effects: [] as Effect[], refresh: vi.fn() };
});

vi.mock("react", () => ({ useEffect: (effect: () => void | (() => void)) => mocks.effects.push(effect) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock("../../../lib/supabase/client", () => ({ createClient: () => mocks.client }));

import { LiveRefresh } from "./live-refresh";

describe("live refresh subscriptions", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.channels.clear();
    mocks.effects.length = 0;
    mocks.refresh.mockClear();
    vi.stubGlobal("document", { addEventListener: vi.fn(), removeEventListener: vi.fn(), visibilityState: "visible" });
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test("concurrent mounts and remounts do not reuse subscribed or closing channels", async () => {
    LiveRefresh();
    const cleanupFirst = mocks.effects[0]();
    await Promise.resolve();

    LiveRefresh();
    const cleanupSecond = mocks.effects[1]();
    await Promise.resolve();
    expect(mocks.channels.size).toBe(2);

    if (typeof cleanupFirst === "function") cleanupFirst();
    LiveRefresh();
    const cleanupThird = mocks.effects[2]();
    await Promise.resolve();
    expect(mocks.channels.size).toBe(3);

    vi.clearAllTimers();
    const active = [...mocks.channels.values()].at(-1)!;
    active.callbacks.get("board_access_events")?.();
    vi.advanceTimersByTime(150);
    expect(mocks.refresh).toHaveBeenCalledOnce();
    if (typeof cleanupSecond === "function") cleanupSecond();
    if (typeof cleanupThird === "function") cleanupThird();
  });
});
