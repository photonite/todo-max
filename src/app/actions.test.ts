import { beforeEach, describe, expect, test, vi } from "vitest";

const getUser = vi.fn();
const from = vi.fn();
const rpc = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser }, from, rpc }),
}));
const sendInviteEmail = vi.fn();
vi.mock("@/lib/sharing/invite-email", () => ({
  sendInviteEmail: (...args: unknown[]) => sendInviteEmail(...args),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));

import {
  acceptShare, createShare, createTodo, deleteTodo, markAllNotificationsRead, removeSuggestion,
  rejectShare, revokeShare,
  setPinned, setStatus, updateDescription, updateTodo,
} from "./actions";

const form = (values: Record<string, string>) => {
  const f = new FormData();
  Object.entries(values).forEach(([k, v]) => f.set(k, v));
  return f;
};
const eq = vi.fn();
const select = vi.fn();
const insert = vi.fn();
const update = vi.fn();
const upsert = vi.fn();
const remove = vi.fn();
const maybeSingle = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  const query = { eq, select, maybeSingle, error: null };
  select.mockReturnValue(query);
  maybeSingle.mockResolvedValue({ data: { description: "theirs", description_version: 4 } });
  rpc.mockResolvedValue({ data: true, error: null });
  eq.mockReturnValue(query);
  select.mockImplementation((columns: string) =>
    columns === "id" ? Promise.resolve({ data: [{ id: "1" }], error: null }) : query,
  );
  // Awaitable on its own, and chainable for inserts that read back the new id.
  insert.mockReturnValue(Object.assign(Promise.resolve({ error: null }), {
    select: () => ({ single: async () => ({ data: { id: "share-1" }, error: null }) }),
  }));
  upsert.mockResolvedValue({ error: null });
  update.mockReturnValue(query);
  remove.mockReturnValue(query);
  from.mockReturnValue({ insert, update, upsert, select, delete: remove });
  getUser.mockResolvedValue({ data: { user: { id: "user-a" } } });
});

describe("signed out", () => {
  test.each([
    ["create", () => createTodo({}, form({ title: "x" }))],
    ["update", () => updateTodo("1", {}, form({ title: "x" }))],
    ["set status", () => setStatus("1", "done")],
    ["edit description", () => updateDescription("1", {}, form({ description: "x" }))],
    ["share", () => createShare("1", {}, form({ mode: "link" }))],
    ["revoke", () => revokeShare("1")],
    ["remove suggestion", () => removeSuggestion("sam@work.com")],
    ["accept", () => acceptShare("t")],
    ["reject", () => rejectShare("t")],
    ["mark all read", () => markAllNotificationsRead()],
    ["delete", () => deleteTodo("1")],
    ["pin", () => setPinned("1", true)],
    ["unpin", () => setPinned("1", false)],
  ])("%s is rejected without touching data", async (_, run) => {
    getUser.mockResolvedValue({ data: { user: null } });
    await expect(run()).rejects.toThrow("redirect:/login");
    expect(from).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("create and edit", () => {
  test.each<Record<string, string>>([
    { title: "  " },
    { title: "a".repeat(201) },
    { title: "ok", description: "a".repeat(2001) },
    { title: "ok", dueDate: "2026-02-30" },
  ])("invalid input saves nothing", async (values) => {
    expect((await createTodo({}, form(values))).error).toBeTruthy();
    expect((await updateTodo("1", {}, form(values))).error).toBeTruthy();
    expect(insert).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });

  test("cleared optional fields are written as null", async () => {
    await updateTodo("1", {}, form({ title: "x", description: "", dueDate: "", baseDescription: "old", baseVersion: "2" }));
    expect(update).toHaveBeenCalledWith({ title: "x", description: null, due_date: null });
    expect(eq).toHaveBeenCalledWith("description_version", 2);
  });

  test("an update that matches no row reports an error", async () => {
    select.mockResolvedValue({ data: [], error: null });
    expect((await updateTodo("1", {}, form({ title: "x" }))).error).toBeTruthy();
  });
});

describe("description conflicts", () => {
  test("an owner save that leaves the description alone does not write it", async () => {
    await updateTodo("1", {}, form({ title: "new", description: "same", baseDescription: "same", baseVersion: "2" }));
    expect(update).toHaveBeenCalledWith({ title: "new", due_date: null });
  });

  test("a stale owner save keeps the draft and returns the current text", async () => {
    select.mockImplementation((columns: string) =>
      columns === "id" ? Promise.resolve({ data: [], error: null }) : { eq },
    );
    const state = await updateTodo("1", {}, form({ title: "x", description: "mine", baseDescription: "old", baseVersion: "3" }));
    expect(state.values?.description).toBe("mine");
    expect(state.conflict).toEqual({ version: 4, description: "theirs" });
  });

  test("a stale recipient save keeps the draft and returns the current text", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    const state = await updateDescription("1", {}, form({ description: "mine", baseVersion: "3" }));
    expect(state.values?.description).toBe("mine");
    expect(state.conflict).toEqual({ version: 4, description: "theirs" });
  });
});

describe("sharing", () => {
  test.each(["open", "accepted", "in_progress", "done"] as const)("setStatus passes %s to the database", async (status) => {
    await setStatus("1", status);
    expect(rpc).toHaveBeenCalledWith("set_todo_status", { p_todo_id: "1", p_status: status });
  });

  test("a link share stores only a hash of the token it returns", async () => {
    const { path } = await createShare("1", {}, form({ mode: "link" }));
    const token = path!.replace("/s/", "");
    const stored = insert.mock.calls[0][0];
    expect(stored).toEqual({ todo_id: "1", mode: "link", invited_email: null, token_hash: expect.stringMatching(/^[0-9a-f]{64}$/) });
    expect(JSON.stringify(stored)).not.toContain(token);
  });

  test.each(["", "sam", "sam@", "sam@work", "a b@work.com"])("invite rejects %j", async (email) => {
    expect((await createShare("1", {}, form({ mode: "invite", email }))).error).toBeTruthy();
    expect(insert).not.toHaveBeenCalled();
  });

  test("invite stores the address", async () => {
    await createShare("1", {}, form({ mode: "invite", email: " sam@work.com " }));
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ mode: "invite", invited_email: "sam@work.com" }));
  });

  describe("invitation email", () => {
    const invite = { mode: "invite", email: "sam@work.com", notify: "on" };

    test.each(["sent", "failed", "limited", "unconfigured"])("%s is reported, with the link", async (outcome) => {
      sendInviteEmail.mockResolvedValue(outcome);
      const state = await createShare("1", {}, form(invite));
      expect(state.email).toEqual({ to: "sam@work.com", outcome });
      const token = state.path!.replace("/s/", "");
      expect(sendInviteEmail).toHaveBeenCalledWith(expect.anything(), "share-1", token);
    });

    test("is not sent when deselected", async () => {
      const state = await createShare("1", {}, form({ mode: "invite", email: "sam@work.com" }));
      expect(state).toEqual({ path: expect.stringMatching(/^\/s\//) });
      expect(sendInviteEmail).not.toHaveBeenCalled();
    });

    test("is not sent for a link share, even if requested", async () => {
      await createShare("1", {}, form({ mode: "link", notify: "on" }));
      expect(sendInviteEmail).not.toHaveBeenCalled();
    });

    test("is not sent when the share could not be created", async () => {
      insert.mockReturnValue({
        select: () => ({ single: async () => ({ data: null, error: { code: "23505" } }) }),
      });
      expect(await createShare("1", {}, form(invite))).toEqual({ error: "This todo is already shared." });
      expect(sendInviteEmail).not.toHaveBeenCalled();
    });
  });

  test("accepting goes to the list, losing the race goes back to the share page", async () => {
    await expect(acceptShare("t")).rejects.toThrow(/redirect:\/$/);
    rpc.mockResolvedValue({ data: false, error: null });
    await expect(acceptShare("t")).rejects.toThrow("redirect:/s/t");
  });
});

describe("notifications", () => {
  const is = vi.fn();
  beforeEach(() => {
    is.mockResolvedValue({ error: null });
    eq.mockReturnValue({ eq, is });
    update.mockReturnValue({ eq });
  });

  test("marks all of the current user's as read", async () => {
    await markAllNotificationsRead();
    expect(eq).toHaveBeenCalledWith("user_id", "user-a");
    expect(is).toHaveBeenCalledWith("read_at", null);
  });
});

describe("suggestions", () => {
  test("removes only the current user's entry for that address", async () => {
    await removeSuggestion("sam@work.com");
    expect(from).toHaveBeenCalledWith("invite_contacts");
    expect(remove).toHaveBeenCalled();
    expect(eq).toHaveBeenCalledWith("owner_id", "user-a");
    expect(eq).toHaveBeenCalledWith("canonical", "sam@work.com");
  });
});

describe("pins", () => {
  test("pin inserts for the current user", async () => {
    await setPinned("1", true);
    expect(upsert).toHaveBeenCalledWith(
      { user_id: "user-a", todo_id: "1" },
      { onConflict: "user_id,todo_id", ignoreDuplicates: true },
    );
  });

  test("unpin deletes only the current user's pin", async () => {
    await setPinned("1", false);
    expect(remove).toHaveBeenCalled();
    expect(eq).toHaveBeenCalledWith("user_id", "user-a");
    expect(eq).toHaveBeenCalledWith("todo_id", "1");
  });
});
