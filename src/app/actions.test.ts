import { beforeEach, describe, expect, test, vi } from "vitest";

const getUser = vi.fn();
const from = vi.fn();
const rpc = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser }, from, rpc }),
}));
vi.mock("@supabase/supabase-js", async (importOriginal) => ({
  ...await importOriginal<typeof import("@supabase/supabase-js")>(),
  createClient: () => ({ auth: { getUser }, from, rpc }),
}));
vi.mock("@/lib/supabase/env", () => ({
  supabaseUrl: "https://example.supabase.co",
  supabaseKey: "test-key",
}));
const sendInviteEmail = vi.fn();
vi.mock("@/lib/sharing/invite-email", () => ({
  sendInviteEmail: (...args: unknown[]) => sendInviteEmail(...args),
}));
vi.mock("next-intl/server", async () => {
  const { translatorFor } = await import("@/i18n/translate");
  return { getTranslations: async (namespace: string) => translatorFor("en", namespace) };
});
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));

import {
  acceptShare, createTodo, deleteTodo, invitePeople, leaveTodo, removeMember, replaceLink, turnOffLink, withdrawInvite, markAllNotificationsRead, removeSuggestion,
  rejectShare, undoComplete,
  setFrame, setSize, setLook, setPinned, setBoardSort, arrangeNotes, setStatus, updateDescription, updateTodo,
  addComment, deleteComment, editComment,
  addSubtask, setAssigned, addAttachment, removeAttachment,
} from "./actions";
import { POST as createTodoRequest } from "./api/form-saves/todos/route";
import { POST as deleteTodoRequest } from "./api/form-saves/todos/[id]/delete/route";
import { POST as leaveBoardRequest } from "./api/form-saves/boards/[id]/leave/route";
import { POST as deleteSharedBoardRequest } from "./api/form-saves/boards/[id]/delete-shared/route";
import { POST as placeTodoRequest } from "./api/form-saves/todos/[id]/board/route";
import { POST as placeCardsRequest } from "./api/form-saves/boards/place-cards/route";

const form = (values: Record<string, string>) => {
  const f = new FormData();
  Object.entries(values).forEach(([k, v]) => f.set(k, v));
  return f;
};
const saveRequest = (path: string, values: Record<string, string>) => new Request(`https://app.example${path}`, {
  method: "POST",
  headers: {
    host: "app.example",
    origin: "https://app.example",
    authorization: "Bearer token",
    "x-form-locale": "en",
  },
  body: form(values),
});
const eq = vi.fn();
const select = vi.fn();
const insert = vi.fn();
const update = vi.fn();
const upsert = vi.fn();
const remove = vi.fn();
const maybeSingle = vi.fn();
const order = vi.fn();
const limit = vi.fn();
const inList = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  const query = { eq, select, maybeSingle, order, limit, in: inList, error: null };
  order.mockReturnValue(query);
  limit.mockReturnValue(query);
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
    ["invite", () => invitePeople("1", {}, form({ email: "sam@work.com" }))],
    ["new link", () => replaceLink("1")],
    ["link off", () => turnOffLink("1")],
    ["cancel invite", () => withdrawInvite("i")],
    ["remove member", () => removeMember("1", "u")],
    ["leave", () => leaveTodo("1")],
    ["undo", () => undoComplete("1")],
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
  test("tracked creation matches the Server Action's results and mutation", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(123);
    try {
      for (const values of [
        { title: " ", color: "pink" },
        { title: "Test", color: "pink" },
      ]) {
        rpc.mockClear();
        const actionResult = await createTodo({}, form(values));
        const actionCalls = rpc.mock.calls.slice();
        rpc.mockClear();
        const response = await createTodoRequest(saveRequest("/api/form-saves/todos", values));
        expect(await response.json()).toEqual(actionResult);
        expect(rpc.mock.calls).toEqual(actionCalls);
      }
      const values = { title: "Test", color: "pink" };
      rpc.mockResolvedValueOnce({ data: null, error: { code: "42501" }, status: 403 });
      const actionResult = await createTodo({}, form(values));
      rpc.mockResolvedValueOnce({ data: null, error: { code: "42501" }, status: 403 });
      const response = await createTodoRequest(saveRequest("/api/form-saves/todos", values));
      expect(await response.json()).toEqual(actionResult);
      expect(actionResult.error).toBeTruthy();
    } finally {
      now.mockRestore();
    }
  });

  test("tracked creation treats an interrupted database response as uncertain", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "", message: "fetch failed" }, status: 0 });
    const response = await createTodoRequest(saveRequest("/api/form-saves/todos", { title: "Test", color: "pink" }));
    expect(response.status).toBe(503);
    expect(response.headers.has("set-cookie")).toBe(false);
  });

  test("both creation transports reject an unauthenticated user without mutation", async () => {
    getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(createTodo({}, form({ title: "Test" }))).rejects.toThrow("redirect:/login");
    const response = await createTodoRequest(saveRequest("/api/form-saves/todos", { title: "Test" }));
    expect(response.status).toBe(401);
    expect(response.headers.has("set-cookie")).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  test("tracked deletion returns the Server Action's redirect as data", async () => {
    const id = "11111111-1111-4111-8111-111111111111";
    select.mockReturnValue({ maybeSingle });
    await expect(deleteTodo(id)).rejects.toThrow("redirect:/");
    const response = await deleteTodoRequest(
      saveRequest(`/api/form-saves/todos/${id}/delete`, { confirm: "yes" }),
      { params: Promise.resolve({ id }) },
    );
    expect(await response.json()).toEqual({ destination: "/" });
  });

  test("creates a shared board card atomically and reports errors", async () => {
    const values = { title: "Shared", board: "af050000-0000-0000-0000-000000000011", sharedBoard: "true", color: "blue", frame: "heart" };
    expect((await createTodo({}, form(values))).saved).toBeTruthy();
    expect(rpc).toHaveBeenCalledWith("create_board_card", expect.objectContaining({ p_board_id: values.board, p_title: "Shared", p_color: "blue", p_frame: "heart" }));
    expect(insert).not.toHaveBeenCalled();
    rpc.mockResolvedValueOnce({ error: { message: "not allowed" } });
    expect((await createTodo({}, form(values))).error).toBeTruthy();
  });

  const BOARD = "af050000-0000-0000-0000-000000000011";
  const HOME = "af050000-0000-0000-0000-000000000012";
  const CARD = "af050000-0000-0000-0000-000000000021";
  const params = (id: string) => ({ params: Promise.resolve({ id }) });

  test("leaving a board sends what to do with the person's own cards, and keeps them by default", async () => {
    rpc.mockResolvedValue({ error: null });
    expect((await leaveBoardRequest(saveRequest(`/api/form-saves/boards/${BOARD}/leave`, {}), params(BOARD))).status).toBe(200);
    expect(rpc).toHaveBeenLastCalledWith("leave_board", { p_board_id: BOARD, p_choice: "keep", p_to_board: null });
    await leaveBoardRequest(saveRequest(`/api/form-saves/boards/${BOARD}/leave`, { choice: "board", board: HOME }), params(BOARD));
    expect(rpc).toHaveBeenLastCalledWith("leave_board", { p_board_id: BOARD, p_choice: "board", p_to_board: HOME });
    expect((await leaveBoardRequest(saveRequest(`/api/form-saves/boards/${BOARD}/leave`, { choice: "sideways" }), params(BOARD))).status).toBe(400);
    // Taking the cards to a board needs one, and no other choice takes one.
    expect((await leaveBoardRequest(saveRequest(`/api/form-saves/boards/${BOARD}/leave`, { choice: "board" }), params(BOARD))).status).toBe(503);
    expect((await leaveBoardRequest(saveRequest(`/api/form-saves/boards/${BOARD}/leave`, { choice: "delete", board: HOME }), params(BOARD))).status).toBe(503);
  });

  test("deleting a shared board sends what to do with the person's own cards, and leaves them with no board by default", async () => {
    rpc.mockResolvedValue({ error: null });
    expect(await (await deleteSharedBoardRequest(saveRequest(`/api/form-saves/boards/${BOARD}/delete-shared`, {}), params(BOARD))).json()).toEqual({ destination: "/" });
    expect(rpc).toHaveBeenLastCalledWith("delete_shared_board", { p_board_id: BOARD, p_choice: "unsorted", p_to_board: null });
    await deleteSharedBoardRequest(saveRequest(`/api/form-saves/boards/${BOARD}/delete-shared`, { choice: "delete" }), params(BOARD));
    expect(rpc).toHaveBeenLastCalledWith("delete_shared_board", { p_board_id: BOARD, p_choice: "delete", p_to_board: null });
    expect((await deleteSharedBoardRequest(saveRequest(`/api/form-saves/boards/${BOARD}/delete-shared`, { choice: "keep" }), params(BOARD))).status).toBe(400);
  });

  test("placing a card takes it off one place and puts it on another", async () => {
    rpc.mockResolvedValue({ error: null });
    await placeTodoRequest(saveRequest(`/api/form-saves/todos/${CARD}/board`, { from: "focus", to: HOME }), params(CARD));
    expect(rpc).toHaveBeenLastCalledWith("place_todo", { p_todo_id: CARD, p_from: "focus", p_to: HOME });
    await placeTodoRequest(saveRequest(`/api/form-saves/todos/${CARD}/board`, { from: "", to: "focus" }), params(CARD));
    expect(rpc).toHaveBeenLastCalledWith("place_todo", { p_todo_id: CARD, p_from: null, p_to: "focus" });
    expect((await placeTodoRequest(saveRequest(`/api/form-saves/todos/${CARD}/board`, { from: "unsorted", to: "" }), params(CARD))).status).toBe(400);
  });

  test("placing many cards sends them in one call and returns each card's outcome", async () => {
    rpc.mockResolvedValue({ data: [{ todo_id: CARD, outcome: "skipped", took_off: false, put_on: false }], error: null });
    const ids = JSON.stringify([CARD]);
    const response = await placeCardsRequest(saveRequest("/api/form-saves/boards/place-cards", { ids, from: "focus", to: HOME }));
    expect(rpc).toHaveBeenLastCalledWith("place_cards", { p_todo_ids: [CARD], p_from: "focus", p_to: HOME });
    expect(await response.json()).toEqual({ cards: [{ id: CARD, outcome: "skipped", tookOff: false, putOn: false }] });
    const status = async (values: Record<string, string>) => (await placeCardsRequest(saveRequest("/api/form-saves/boards/place-cards", values))).status;
    expect(await status({ ids, from: "unsorted", to: HOME })).toBe(400);
    expect(await status({ ids, from: HOME, to: HOME })).toBe(400);
    expect(await status({ ids: JSON.stringify(Array(201).fill(CARD)), from: "", to: HOME })).toBe(400);
    expect(await status({ ids: JSON.stringify(["nope"]), from: "", to: HOME })).toBe(400);
    expect(await status({ ids: "[]", from: "", to: HOME })).toBe(400);
    rpc.mockResolvedValueOnce({ data: null, error: { code: "42501" } });
    expect(await status({ ids, from: HOME, to: "" })).toBe(400);
  });

  test("a card made while Unsorted is open is made on Focus", async () => {
    expect((await createTodo({}, form({ title: "Loose", board: "unsorted" }))).saved).toBeTruthy();
    expect(rpc).toHaveBeenCalledWith("create_personal_card", expect.objectContaining({ p_board_id: null, p_title: "Loose" }));
  });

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

  test.each<Record<string, string>>([
    { title: "ok", frame: "invalid" },
    { title: "ok", size: "invalid" },
    { title: "ok", board: "invalid" },
    { title: "ok", kind: "invalid" },
    { title: "ok", sharedBoard: "invalid" },
  ])("rejects malformed creation choices before saving", async (values) => {
    expect((await createTodo({}, form(values))).error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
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

describe("note look", () => {
  test.each([{ color: "brown" }, { paper: "papyrus" }])("refuses %o", async (look) => {
    await expect(setLook("1", look)).rejects.toThrow("Unknown color or paper.");
  });
});

describe("frames", () => {
  test("a new todo can be created framed", async () => {
    await createTodo({}, form({ title: "x", frame: "heart" }));
    expect(rpc).toHaveBeenCalledWith("create_personal_card", expect.objectContaining({ p_title: "x", p_frame: "heart" }));
  });
  test("a failed personal creation reports an error instead of partial success", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: "42501" } });
    expect((await createTodo({}, form({ title: "x", frame: "heart" }))).error).toBeTruthy();
  });
  test("refuses an unknown frame", async () => {
    await expect(setFrame("1", "gold")).rejects.toThrow("Unknown frame.");
    expect(from).not.toHaveBeenCalled();
  });
  test("sets the caller's own frame", async () => {
    await setFrame("1", "tape");
    expect(upsert).toHaveBeenCalledWith({ user_id: "user-a", todo_id: "1", frame: "tape" });
  });
  test("clears it", async () => {
    await setFrame("1", null);
    expect(remove).toHaveBeenCalled();
    expect(eq).toHaveBeenCalledWith("todo_id", "1");
  });
});

describe("note size", () => {
  test("refuses an unknown size", async () => {
    await expect(setSize("1", "huge")).rejects.toThrow("Unknown size.");
  });
  test("sets the caller's own size", async () => {
    await setSize("1", "large");
    expect(upsert).toHaveBeenCalledWith({ user_id: "user-a", todo_id: "1", size: "large" });
  });
  test("normal removes it", async () => {
    await setSize("1", null);
    expect(remove).toHaveBeenCalled();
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

  test("a new link stores only a hash of the token it returns", async () => {
    const path = await replaceLink("1");
    const token = path.replace("/s/", "");
    expect(rpc).toHaveBeenCalledWith("replace_todo_link", { p_todo_id: "1", p_token_hash: expect.stringMatching(/^[0-9a-f]{64}$/) });
    expect(JSON.stringify(rpc.mock.calls)).not.toContain(token);
  });

  test.each([
    ["link off", () => turnOffLink("1"), "turn_off_todo_link", { p_todo_id: "1" }],
    ["cancel invite", () => withdrawInvite("i1"), "withdraw_invite", { p_invite_id: "i1" }],
    ["remove member", () => removeMember("1", "u2"), "remove_member", { p_todo_id: "1", p_user_id: "u2" }],
  ])("%s calls its database function, and throws if that refuses", async (_, run, fn, args) => {
    await run();
    expect(rpc).toHaveBeenCalledWith(fn, args);
    rpc.mockResolvedValue({ error: { code: "42501" } });
    await expect(run()).rejects.toThrow();
  });

  test("leaving goes back to the list, and throws if the database refuses", async () => {
    await expect(leaveTodo("1")).rejects.toThrow("redirect:/");
    expect(rpc).toHaveBeenCalledWith("leave_todo", { p_todo_id: "1" });
    rpc.mockResolvedValue({ error: { code: "42501" } });
    await expect(leaveTodo("1")).rejects.toThrow("Couldn't leave");
  });

  test.each([true, false])("undo reports whether the database accepted it: %s", async (accepted) => {
    rpc.mockResolvedValue({ data: accepted, error: null });
    expect(await undoComplete("1")).toBe(accepted);
    expect(rpc).toHaveBeenCalledWith("undo_complete", { p_todo_id: "1" });
  });

  describe("inviting", () => {
    const invite = (emails: string[], notify = true) => {
      const f = form(notify ? { notify: "on" } : {});
      emails.forEach((e) => f.append("email", e));
      return invitePeople("1", {}, f);
    };
    beforeEach(() => {
      let n = 0;
      rpc.mockImplementation(async () => ({ data: { status: "created", id: `invite-${++n}` }, error: null }));
      sendInviteEmail.mockResolvedValue("sent");
    });

    test.each(["sam", "sam@", "sam@work"])("%j is reported as invalid and not sent to the database", async (email) => {
      expect((await invite([email])).results).toEqual([{ email, status: "invalid" }]);
      expect(rpc).not.toHaveBeenCalled();
    });

    test("nothing entered is an error", async () => {
      expect((await invite(["  "])).error).toBeTruthy();
    });

    test("each address gets its own invite, token and email", async () => {
      const { results } = await invite(["sam@work.com", "mia@work.com"]);
      expect(results).toEqual([
        { email: "sam@work.com", status: "created", outcome: "sent", path: expect.stringMatching(/^\/s\//) },
        { email: "mia@work.com", status: "created", outcome: "sent", path: expect.stringMatching(/^\/s\//) },
      ]);
      const tokens = results!.map((r) => (r as { path: string }).path.replace("/s/", ""));
      expect(new Set(tokens).size).toBe(2);
      expect(sendInviteEmail).toHaveBeenNthCalledWith(1, expect.anything(), "invite-1", tokens[0]);
      expect(sendInviteEmail).toHaveBeenNthCalledWith(2, expect.anything(), "invite-2", tokens[1]);
    });

    test("comma-separated input is split, and repeats are dropped", async () => {
      expect((await invite(["sam@work.com, mia@work.com", "sam@work.com"])).results).toHaveLength(2);
    });

    test.each(["failed", "limited", "unconfigured"])("%s is reported per address, with the link", async (outcome) => {
      sendInviteEmail.mockResolvedValueOnce("sent").mockResolvedValueOnce(outcome);
      const { results } = await invite(["sam@work.com", "mia@work.com"]);
      expect(results!.map((r) => r.status === "created" && r.outcome)).toEqual(["sent", outcome]);
      expect(results!.every((r) => "path" in r)).toBe(true);
    });

    test("no email when deselected", async () => {
      const { results } = await invite(["sam@work.com"], false);
      expect(results).toEqual([{ email: "sam@work.com", status: "created", path: expect.any(String) }]);
      expect(sendInviteEmail).not.toHaveBeenCalled();
    });

    test.each(["exists", "member"])("%s sends nothing and returns no link", async (status) => {
      rpc.mockResolvedValue({ data: { status }, error: null });
      expect((await invite(["sam@work.com"])).results).toEqual([{ email: "sam@work.com", status }]);
      expect(sendInviteEmail).not.toHaveBeenCalled();
    });

    test("one address failing does not stop the others", async () => {
      rpc.mockResolvedValueOnce({ data: null, error: { message: "boom" } });
      const { results } = await invite(["sam@work.com", "mia@work.com"]);
      expect(results!.map((r) => r.status)).toEqual(["error", "created"]);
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

describe("board order", () => {
  const ids = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222", "33333333-3333-4333-8333-333333333333"];

  test("a pinned note goes to the end of the arranged ones, and an unpinned one is no longer arranged", async () => {
    await setPinned("1", true);
    expect(upsert).toHaveBeenCalledWith({ user_id: "user-a", todo_id: "1", position: 1024 }, { onConflict: "user_id,todo_id" });
    await setPinned("1", false);
    expect(from).toHaveBeenCalledWith("todo_positions");
    expect(remove).toHaveBeenCalled();
  });

  test("the sort is saved for the viewer", async () => {
    await setBoardSort("title");
    expect(from).toHaveBeenCalledWith("board_preferences");
    expect(upsert).toHaveBeenCalledWith({ user_id: "user-a", sort: "title" }, { onConflict: "user_id" });
  });

  test("a shared board member saves their own sort separately", async () => {
    const board = "af050000-0000-0000-0000-000000000011";
    await setBoardSort("title", board, true);
    expect(from).toHaveBeenCalledWith("board_member_sorts");
    expect(upsert).toHaveBeenCalledWith({ user_id: "user-a", board_id: board, sort: "title" }, { onConflict: "board_id,user_id" });
  });

  test("a sort that does not exist is refused", async () => {
    await expect(setBoardSort("random")).rejects.toThrow();
    expect(upsert).not.toHaveBeenCalled();
  });

  test("an arranged order is saved with the pinned notes first, and the sort becomes custom", async () => {
    inList.mockResolvedValue({ data: [{ todo_id: ids[2] }], error: null });
    await arrangeNotes([ids[0], ids[1], ids[2]]);
    expect(upsert).toHaveBeenCalledWith(
      [{ user_id: "user-a", todo_id: ids[2], position: 0 }, { user_id: "user-a", todo_id: ids[0], position: 1024 }, { user_id: "user-a", todo_id: ids[1], position: 2048 }],
      { onConflict: "user_id,todo_id" },
    );
    expect(upsert).toHaveBeenCalledWith({ user_id: "user-a", sort: "custom" }, { onConflict: "user_id" });
  });

  test("a note dropped across the pinned line is pinned, and the order is saved with it first among the pinned", async () => {
    inList.mockResolvedValue({ data: [{ todo_id: ids[1] }], error: null });
    await arrangeNotes([ids[0], ids[1]], { id: ids[1], pinned: true });
    expect(upsert).toHaveBeenCalledWith({ user_id: "user-a", todo_id: ids[1] }, { onConflict: "user_id,todo_id", ignoreDuplicates: true });
    expect(upsert).toHaveBeenCalledWith([{ user_id: "user-a", todo_id: ids[1], position: 0 }, { user_id: "user-a", todo_id: ids[0], position: 1024 }], { onConflict: "user_id,todo_id" });
  });

  test("and unpinned the same way", async () => {
    inList.mockResolvedValue({ data: [], error: null });
    await arrangeNotes([ids[0], ids[1]], { id: ids[0], pinned: false });
    expect(remove).toHaveBeenCalled();
    expect(eq).toHaveBeenCalledWith("todo_id", ids[0]);
  });

  test("a change to a note that is not in the order is refused", async () => {
    await expect(arrangeNotes([ids[0]], { id: ids[1], pinned: true })).rejects.toThrow();
    expect(upsert).not.toHaveBeenCalled();
  });

  test.each([[[]], [["not-an-id"]], [[ids[0], ids[0]]]])("%j is not saved", async (list) => {
    await expect(arrangeNotes(list)).rejects.toThrow();
    expect(upsert).not.toHaveBeenCalled();
  });

  test("signed out, nothing is saved", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    await expect(arrangeNotes([ids[0]])).rejects.toThrow();
    expect(upsert).not.toHaveBeenCalled();
  });
});

describe("comments", () => {
  test.each(["", "   ", "\n\n", "\u200B", " \u2060\uFEFF "])("%j is not posted", async (body) => {
    expect((await addComment("t1", body)).error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
  });

  test("over the limit is not posted, and says the limit", async () => {
    expect((await addComment("t1", "a".repeat(2001))).error).toContain("2000");
    expect(rpc).not.toHaveBeenCalled();
  });

  test("the limit counts characters, not UTF-16 units", async () => {
    expect(await addComment("t1", "🎉".repeat(2000))).toEqual({});
  });

  test("posts through the database function, which sets the author", async () => {
    expect(await addComment("t1", "which day?")).toEqual({});
    expect(rpc).toHaveBeenCalledWith("add_comment", { p_todo_id: "t1", p_body: "which day?" });
  });

  test("a failed call returns an error instead of throwing, so the text survives", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "nope" } });
    expect((await addComment("t1", "which day?")).error).toMatch(/Couldn't post/);
  });

  test("an edit or delete the database refuses is reported", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    expect((await editComment(1, "mine now")).error).toBeTruthy();
    expect((await deleteComment(1)).error).toBeTruthy();
  });
});

describe("addSubtask", () => {
  test("adds it under the parent, with the title trimmed", async () => {
    expect(await addSubtask("t1", "  book flights ")).toEqual({});
    expect(rpc).toHaveBeenCalledWith("add_subtask", { p_parent_id: "t1", p_title: "book flights", p_kind: "todo" });
  });

  test.each(["", "   ", "x".repeat(201)])("rejects %j without calling the database", async (title) => {
    expect((await addSubtask("t1", title)).error).toBeTruthy();
    expect(rpc).not.toHaveBeenCalled();
  });

  test("says so when it would be too deep", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "23514" } });
    expect((await addSubtask("t1", "x")).error).toMatch(/deeper/);
  });

  test("returns an error when it isn't allowed", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "42501" } });
    expect((await addSubtask("t1", "x")).error).toMatch(/Couldn't add/);
  });
});

describe("setAssigned", () => {
  test.each([[true, "assign_todo"], [false, "unassign_todo"]])("%s calls %s", async (assigned, fn) => {
    await setAssigned("t1", "u2", assigned);
    expect(rpc).toHaveBeenCalledWith(fn, { p_todo_id: "t1", p_user_id: "u2" });
  });

  test("throws when it isn't allowed", async () => {
    rpc.mockResolvedValue({ error: { code: "42501" } });
    await expect(setAssigned("t1", "u2", true)).rejects.toThrow();
  });
});

describe("attachments", () => {
  test("keeps the given name", async () => {
    expect(await addAttachment("t1", " Floor plan ", "https://figma.com/file/abc")).toEqual({});
    expect(rpc).toHaveBeenCalledWith("add_attachment", { p_todo_id: "t1", p_name: "Floor plan", p_url: "https://figma.com/file/abc" });
  });

  test("names it after the host when no name is given", async () => {
    await addAttachment("t1", "  ", "https://figma.com/file/abc");
    expect(rpc).toHaveBeenCalledWith("add_attachment", expect.objectContaining({ p_name: "figma.com" }));
  });

  test.each(["javascript:alert(1)", "file:///etc/passwd", "not a link", ""])("refuses %j without calling the database", async (url) => {
    expect((await addAttachment("t1", "x", url)).error).toMatch(/web address/);
    expect(rpc).not.toHaveBeenCalled();
  });

  test("says so at the limit", async () => {
    rpc.mockResolvedValue({ data: null, error: { code: "54000" } });
    expect((await addAttachment("t1", "x", "https://a.test")).error).toMatch(/20 attachments/);
  });

  test("removing throws when nothing was removed", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    await expect(removeAttachment("a1")).rejects.toThrow();
  });
});
