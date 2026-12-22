import { describe, expect, test, vi } from "vitest";
import { OperationOwner, type SaveOutcome } from "./operation-owner";

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

function setup() {
  let token = { accountId: "alice", accessToken: "token", expiresAt: Date.now() + 60_000 };
  const owner = new OperationOwner(() => token);
  owner.setAccount("alice");
  return { owner, setToken: (next: typeof token) => { token = next; } };
}

describe("operation owner", () => {
  test("keeps independent operations after subscribers leave and clears a successful snapshot", async () => {
    const { owner } = setup();
    const first = deferred<SaveOutcome<string>>();
    const listener = vi.fn();
    const unsubscribe = owner.subscribe(listener);
    const slow = owner.start({ scope: "note", label: "Note", snapshot: { title: "draft" }, authenticationError: "Sign in", send: () => first.promise });
    const fast = owner.start({ scope: "board", label: "Board", authenticationError: "Sign in", send: async () => ({ status: "succeeded", value: "saved" }) });
    unsubscribe();
    expect(await fast.settled).toEqual({ status: "succeeded", value: "saved" });
    expect(owner.getSnapshot().map((operation) => operation.status)).toEqual(["pending", "succeeded"]);
    first.resolve({ status: "succeeded", value: "saved" });
    await slow.settled;
    expect(owner.getSnapshot()[0]).toEqual({ id: slow.id, scope: "note", label: "Note", status: "succeeded" });
    expect(listener).toHaveBeenCalledTimes(2);
    owner.discard(slow.id);
    expect(owner.getSnapshot()).toHaveLength(1);
  });

  test("keeps a copied recovery snapshot on failure without automatically resending", async () => {
    const { owner } = setup();
    const fields = ["first"];
    const send = vi.fn(async () => ({ status: "failed" as const, error: "Not saved" }));
    const operation = owner.start({ scope: "note", label: "Note", snapshot: { title: "draft", tags: fields }, authenticationError: "Sign in", send });
    fields.push("later");
    expect(await operation.settled).toEqual({ status: "failed", error: "Not saved" });
    expect(owner.getSnapshot()[0]).toMatchObject({ status: "failed", error: "Not saved", snapshot: { title: "draft", tags: ["first"] } });
    expect(send).toHaveBeenCalledTimes(1);
    owner.discard(operation.id);
    expect(owner.getSnapshot()).toEqual([]);
  });

  test("reports unavailable, expired, and wrong-account tokens without sending", async () => {
    for (const token of [
      { accountId: "alice", accessToken: "", expiresAt: Date.now() + 60_000 },
      { accountId: "alice", accessToken: "token", expiresAt: Date.now() - 1 },
      { accountId: "bob", accessToken: "token", expiresAt: Date.now() + 60_000 },
    ]) {
      const { owner, setToken } = setup();
      setToken(token);
      const send = vi.fn();
      const operation = owner.start({ scope: "note", label: "Note", snapshot: { title: "draft" }, authenticationError: "Sign in", send });
      expect(await operation.settled).toEqual({ status: "failed", error: "Sign in" });
      expect(owner.getSnapshot()[0]).toMatchObject({ status: "failed", snapshot: { title: "draft" } });
      expect(send).not.toHaveBeenCalled();
    }
  });

  test("keeps an unsent draft when the initial session matches the rendered account", async () => {
    const owner = new OperationOwner(() => null);
    owner.initializeAccount("alice");
    const operation = owner.start({ scope: "board", label: "Board", snapshot: { name: "Draft" }, authenticationError: "Sign in", send: vi.fn() });
    expect(await operation.settled).toEqual({ status: "failed", error: "Sign in" });
    owner.setAccount("alice");
    expect(owner.getSnapshot()[0]).toMatchObject({ status: "failed", snapshot: { name: "Draft" } });
    owner.setAccount("bob");
    owner.initializeAccount("alice");
    expect(owner.getAccountId()).toBe("bob");
    expect(owner.getSnapshot()).toEqual([]);
  });

  test("reports an unavailable session if reading the token fails before sending", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const owner = new OperationOwner(() => { throw new Error("session unavailable"); });
      owner.setAccount("alice");
      const send = vi.fn();
      const operation = owner.start({ scope: "note", label: "Note", authenticationError: "Sign in", send });
      expect(await operation.settled).toEqual({ status: "failed", error: "Sign in" });
      expect(send).not.toHaveBeenCalled();
      expect(log).toHaveBeenCalledOnce();
    } finally {
      log.mockRestore();
    }
  });

  test("treats a lost response as unknown without retrying", async () => {
    const { owner } = setup();
    const send = vi.fn(async () => { throw new Error("Connection lost"); });
    const operation = owner.start({ scope: "note", label: "Note", snapshot: { title: "draft" }, authenticationError: "Sign in", send });
    expect(await operation.settled).toEqual({ status: "unknown" });
    expect(owner.getSnapshot()[0].status).toBe("unknown");
    expect(send).toHaveBeenCalledTimes(1);
    // An unsure entry can be dismissed, which only removes it.
    owner.discard(operation.id);
    expect(owner.getSnapshot()).toEqual([]);
    expect(send).toHaveBeenCalledTimes(1);
  });

  test("runs a repeatable operation again in place of its unsure entry", async () => {
    const { owner } = setup();
    const send = vi.fn()
      .mockRejectedValueOnce(new Error("Connection lost"))
      .mockResolvedValueOnce({ status: "succeeded", value: "saved" });
    const first = owner.start({ scope: "delete:1", label: "Delete", authenticationError: "Sign in", repeatable: true, send });
    expect(await first.settled).toEqual({ status: "unknown" });
    expect(owner.canRepeat(first.id)).toBe(true);
    const again = owner.repeat(first.id)!;
    expect(owner.getSnapshot().map((operation) => operation.id)).toEqual([again.id]);
    expect(await again.settled).toEqual({ status: "succeeded", value: "saved" });
    expect(send).toHaveBeenCalledTimes(2);
  });

  test("does not offer to repeat what is not safe to repeat, or still running", async () => {
    const { owner } = setup();
    const lost = owner.start({ scope: "comment", label: "Comment", authenticationError: "Sign in", send: async () => { throw new Error("lost"); } });
    await lost.settled;
    expect(owner.canRepeat(lost.id)).toBe(false);
    expect(owner.repeat(lost.id)).toBeUndefined();
    const slow = deferred<SaveOutcome<string>>();
    const running = owner.start({ scope: "delete:2", label: "Delete", authenticationError: "Sign in", repeatable: true, send: () => slow.promise });
    expect(owner.canRepeat(running.id)).toBe(false);
    slow.resolve({ status: "failed", error: "No" });
    await running.settled;
    expect(owner.canRepeat(running.id)).toBe(true);
  });

  test("does not repeat a choice that a newer one has replaced, and dismissing an unsure one lets later ones go", async () => {
    const { owner } = setup();
    const order = "board:color";
    const send = vi.fn(async () => ({ status: "succeeded" as const, value: "ok" }));
    const lost = owner.start({ scope: "board", label: "Color", authenticationError: "Sign in", order, repeatable: true, send: async () => { throw new Error("lost"); } });
    const newer = owner.start({ scope: "board", label: "Color", authenticationError: "Sign in", order, repeatable: true, send });
    await lost.settled;
    expect(owner.canRepeat(lost.id)).toBe(false);
    expect(send).not.toHaveBeenCalled();
    owner.discard(lost.id);
    expect(await newer.settled).toEqual({ status: "succeeded", value: "ok" });
  });

  test("never sends queued work after an account change, even if the first account returns", async () => {
    const { owner } = setup();
    const send = vi.fn();
    const operation = owner.start({ scope: "note", label: "Note", authenticationError: "Sign in", send });
    owner.setAccount("bob");
    owner.setAccount("alice");
    expect(await operation.settled).toEqual({ status: "account-changed" });
    expect(send).not.toHaveBeenCalled();
    expect(owner.getSnapshot()).toEqual([]);
  });

  test("orders saves for the same setting without blocking another setting", async () => {
    const { owner } = setup();
    const first = deferred<SaveOutcome<string>>();
    const sendFirst = vi.fn(() => first.promise);
    const sendSecond = vi.fn(async () => ({ status: "succeeded" as const, value: "second" }));
    const sendOther = vi.fn(async () => ({ status: "succeeded" as const, value: "other" }));
    const order = "board:color";
    const a = owner.start({ scope: "board", label: "Color", authenticationError: "Sign in", order, send: sendFirst });
    const b = owner.start({ scope: "board", label: "Color", authenticationError: "Sign in", order, send: sendSecond });
    const c = owner.start({ scope: "board", label: "Surface", authenticationError: "Sign in", order: "board:surface", send: sendOther });
    expect(await c.settled).toEqual({ status: "succeeded", value: "other" });
    expect(sendFirst).toHaveBeenCalledOnce();
    expect(sendSecond).not.toHaveBeenCalled();
    expect(owner.getSnapshot().slice(0, 2).map((operation) => operation.status)).toEqual(["pending", "pending"]);
    first.resolve({ status: "succeeded", value: "first" });
    expect(await a.settled).toEqual({ status: "succeeded", value: "first" });
    expect(await b.settled).toEqual({ status: "succeeded", value: "second" });
    expect(sendSecond).toHaveBeenCalledOnce();
  });

  test("does not send later choices while an earlier outcome is unknown", async () => {
    const { owner } = setup();
    const first = deferred<SaveOutcome<string>>();
    const order = "board:color";
    const send = vi.fn(async () => ({ status: "succeeded" as const, value: "later" }));
    const a = owner.start({ scope: "board", label: "Color", authenticationError: "Sign in", order, send: () => first.promise });
    const b = owner.start({ scope: "board", label: "Color", snapshot: { value: "pink" }, authenticationError: "Sign in", order, send });
    const c = owner.start({ scope: "board", label: "Color", snapshot: { value: "blue" }, authenticationError: "Sign in", order, send });
    first.resolve({ status: "unknown" });
    expect(await a.settled).toEqual({ status: "unknown" });
    await Promise.resolve();
    expect(send).not.toHaveBeenCalled();
    expect(owner.getSnapshot()[1]).toMatchObject({ status: "pending", snapshot: { value: "pink" } });
    expect(owner.getSnapshot()[2]).toMatchObject({ status: "pending", snapshot: { value: "blue" } });
    owner.setAccount("bob");
    expect(await b.settled).toEqual({ status: "account-changed" });
    expect(await c.settled).toEqual({ status: "account-changed" });
  });

  test("does not send a queued setting under a different account", async () => {
    const { owner } = setup();
    const first = deferred<SaveOutcome<string>>();
    const order = "board:color";
    const send = vi.fn();
    const a = owner.start({ scope: "board", label: "Color", authenticationError: "Sign in", order, send: () => first.promise });
    const b = owner.start({ scope: "board", label: "Color", authenticationError: "Sign in", order, send });
    await Promise.resolve();
    owner.setAccount("bob");
    expect(await b.settled).toEqual({ status: "account-changed" });
    expect(send).not.toHaveBeenCalled();
    first.resolve({ status: "succeeded", value: "old" });
    expect(await a.settled).toEqual({ status: "account-changed" });
  });

  test("does not restore a prior account's result after switching", async () => {
    const { owner } = setup();
    const pending = deferred<SaveOutcome<string>>();
    const send = vi.fn(() => pending.promise);
    const operation = owner.start({ scope: "invite", label: "Invitation", snapshot: { email: "example@test.invalid" }, authenticationError: "Sign in", send });
    await Promise.resolve();
    expect(send).toHaveBeenCalledOnce();
    owner.discard(operation.id);
    expect(owner.getSnapshot()).toHaveLength(1);
    owner.setAccount("bob");
    pending.resolve({ status: "succeeded", value: "/private-link" });
    expect(await operation.settled).toEqual({ status: "account-changed" });
    expect(owner.getSnapshot()).toEqual([]);
  });

  test("a confirmed transition blocks queued work and late session events", async () => {
    const { owner } = setup();
    const send = vi.fn();
    const queued = owner.start({ scope: "note", label: "Note", snapshot: { title: "draft" }, authenticationError: "Sign in", send });
    owner.beginAccountTransition();
    owner.setAccount("alice");
    const after = owner.start({ scope: "note", label: "Note", snapshot: { title: "other" }, authenticationError: "Sign in", send });
    expect(await queued.settled).toEqual({ status: "account-changed" });
    expect(await after.settled).toEqual({ status: "account-changed" });
    expect(send).not.toHaveBeenCalled();
    expect(owner.getSnapshot()).toEqual([]);
  });

  test("surfaces a late notice on a quick succeeded operation even after auto-discard, unless account changed", async () => {
    const { owner } = setup();
    const first = owner.start({ scope: "invite", label: "Invite by email: a@b.test", authenticationError: "Sign in", send: async () => ({ status: "succeeded", value: "ok" }) });
    await first.settled;
    owner.discard(first.id);
    expect(owner.getSnapshot()).toEqual([]);
    owner.addNotice(first.id, "Email was not sent.");
    expect(owner.getSnapshot()).toEqual([{ id: first.id, scope: "invite", label: "Invite by email: a@b.test", status: "succeeded", notice: "Email was not sent." }]);

    const second = owner.start({ scope: "invite", label: "Invite by email: c@d.test", authenticationError: "Sign in", send: async () => ({ status: "succeeded", value: "ok" }) });
    await second.settled;
    owner.discard(second.id);
    owner.setAccount("bob");
    owner.addNotice(second.id, "Should not cross accounts.");
    expect(owner.getSnapshot()).toEqual([]);
  });
});
