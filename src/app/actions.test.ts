import { beforeEach, describe, expect, test, vi } from "vitest";

const getUser = vi.fn();
const from = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser }, from }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));

import { createTodo, deleteTodo, setDone, setPinned, updateTodo } from "./actions";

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

beforeEach(() => {
  vi.resetAllMocks();
  const query = { eq, select, error: null };
  eq.mockReturnValue(query);
  select.mockResolvedValue({ data: [{ id: "1" }], error: null });
  insert.mockResolvedValue({ error: null });
  upsert.mockResolvedValue({ error: null });
  update.mockReturnValue(query);
  remove.mockReturnValue(query);
  from.mockReturnValue({ insert, update, upsert, delete: remove });
  getUser.mockResolvedValue({ data: { user: { id: "user-a" } } });
});

describe("signed out", () => {
  test.each([
    ["create", () => createTodo({}, form({ title: "x" }))],
    ["update", () => updateTodo("1", {}, form({ title: "x" }))],
    ["set done", () => setDone("1", true)],
    ["delete", () => deleteTodo("1")],
    ["pin", () => setPinned("1", true)],
    ["unpin", () => setPinned("1", false)],
  ])("%s is rejected without touching data", async (_, run) => {
    getUser.mockResolvedValue({ data: { user: null } });
    await expect(run()).rejects.toThrow("redirect:/login");
    expect(from).not.toHaveBeenCalled();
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
    await updateTodo("1", {}, form({ title: "x", description: "", dueDate: "" }));
    expect(update).toHaveBeenCalledWith({ title: "x", description: null, due_date: null });
  });

  test("an update that matches no row reports an error", async () => {
    select.mockResolvedValue({ data: [], error: null });
    expect((await updateTodo("1", {}, form({ title: "x" }))).error).toBeTruthy();
  });
});

describe("status and pins", () => {
  test.each([
    [true, "done"],
    [false, "open"],
  ])("setDone(%s) writes %s", async (done, status) => {
    await setDone("1", done);
    expect(update).toHaveBeenCalledWith({ status });
  });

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
