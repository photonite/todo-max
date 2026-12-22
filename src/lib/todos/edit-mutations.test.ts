import { expect, test, vi } from "vitest";
import { updateTodoMutation } from "./edit-mutations";

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

function recorder() {
  const updates: unknown[] = [];
  const query = { eq: () => query, select: async () => ({ data: [{ id: "t" }], error: null, status: 200 }) };
  const supabase = { from: () => ({ update: (columns: unknown) => { updates.push(columns); return query; } }) };
  return { updates, actor: { supabase } as never };
}
const t = ((key: string) => key) as never;
const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ title: "New", description: "Old", dueDate: "2027-01-02", baseVersion: "1", baseDescription: "Old", ...fields })) f.set(k, v);
  return f;
};

test("a field saved on its own writes only its column", async () => {
  for (const [only, columns] of [["title", { title: "New" }], ["dueDate", { due_date: "2027-01-02" }], ["description", { description: "Old" }]] as const) {
    const { updates, actor } = recorder();
    await updateTodoMutation("t", form({ only }), actor, t);
    expect(updates).toEqual([columns]);
  }
});
test("a save without a field still writes what changed", async () => {
  const { updates, actor } = recorder();
  await updateTodoMutation("t", form({}), actor, t);
  expect(updates).toEqual([{ title: "New", due_date: "2027-01-02" }]);
});
