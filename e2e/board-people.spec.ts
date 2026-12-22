import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { localSessionCookies } from "./local-session";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

test("everyone on a shared board is shown on its cards and can be assigned, until the card or the person leaves", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(180_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname) || new URL(url).port !== "54321") {
    throw new Error("Local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const ids: string[] = [];
  const contexts: BrowserContext[] = [];
  const run = randomUUID().slice(0, 8);

  async function person(name: string): Promise<{ id: string; page: Page }> {
    const email = `people-${run}-${name.toLowerCase()}@example.test`;
    const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: name } });
    if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
    ids.push(created.data.user.id);
    const cookies = await localSessionCookies(url!, publicKey!, created.data.user.id, email);
    const context = await browser.newContext();
    contexts.push(context);
    await context.addCookies(cookies.map(({ name: n, value }) => ({ name: n, value, url: baseURL! })));
    return { id: created.data.user.id, page: await context.newPage() };
  }
  const ok = <T,>(result: { data: T; error: { message: string } | null }): NonNullable<T> => {
    if (result.error) throw new Error(result.error.message);
    return result.data as NonNullable<T>;
  };

  try {
    const lena = await person("Lena");
    const sam = await person("Sam");
    const ana = await person("Ana");
    const board = ok(await admin.from("boards").insert({ user_id: lena.id, name: `Trip ${run}`, color: "blue", position: 1, is_shared: true }).select("id").single()).id;
    ok(await admin.from("board_members").insert([{ board_id: board, user_id: sam.id }, { board_id: board, user_id: ana.id }]));
    const card = ok(await admin.from("todos").insert({ owner_id: lena.id, title: `Plan ${run}` }).select("id").single()).id;
    ok(await admin.from("board_cards").insert({ board_id: board, todo_id: card }));
    const assigned = async () => ok(await admin.from("todo_assignees").select("user_id").eq("todo_id", card)).map((row) => row.user_id);

    // A member sees the owner and every board member on the card, and Ana is told apart with no remove control.
    await sam.page.goto(`/t/${card}?board=${board}`);
    const people = sam.page.locator('[data-testid="todo-screen"]:visible').getByTestId("people-section").getByRole("listitem");
    await expect(people).toHaveCount(3);
    await people.first().getByRole("button").click();
    const anaRow = sam.page.getByTestId("people-details").getByRole("listitem").filter({ hasText: "Ana" });
    await expect(anaRow).toContainText("from the board");
    await expect(anaRow.getByRole("button", { name: /remove/i })).toHaveCount(0);

    // Anyone shown can be assigned.
    await anaRow.getByRole("checkbox").check();
    await expect.poll(assigned).toEqual([ana.id]);

    // When she leaves the board, she is no longer assigned.
    ok(await admin.from("board_members").update({ ended_at: new Date().toISOString(), end_reason: "left" }).eq("board_id", board).eq("user_id", ana.id));
    await expect.poll(assigned).toEqual([]);

    // Taken off the board, the card is back to the people who are on it themselves.
    ok(await admin.from("board_cards").delete().eq("board_id", board).eq("todo_id", card));
    await lena.page.goto(`/t/${card}`);
    await expect(lena.page.locator('[data-testid="todo-screen"]:visible').getByTestId("people-section").getByRole("listitem")).toHaveCount(1);
  } finally {
    await Promise.all(contexts.map((context) => context.close().catch(() => undefined)));
    for (const id of ids) await admin.auth.admin.deleteUser(id);
  }
});
