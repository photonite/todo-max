import { randomUUID } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

test("deleting from the board asks first, can be undone, and is final once the toast ends or the page reloads", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(180_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `delete-${randomUUID().slice(0, 8)}-sam@example.test`;
  const password = "correct horse battery";
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Sam" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext();
  const exists = async (title: string) => {
    const { data } = await admin.from("todos").select("id").eq("owner_id", userId).eq("title", title);
    return (data?.length ?? 0) > 0;
  };
  try {
    let jar: { name: string; value: string }[] = [];
    const client = createServerClient(url, publicKey, { cookies: { getAll: () => [], setAll: (next) => { jar = next; } } });
    const signedIn = await client.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw new Error("Could not sign in the test user.");
    await context.addCookies(jar.map(({ name, value }) => ({ name, value, url: baseURL })));
    const titles = ["Keep me", "Undo me", "Cancel me", "Time me", "Close me", "Retry me"];
    for (const title of titles) {
      const made = await admin.from("todos").insert({ owner_id: userId, title, kind: "todo", color: "yellow" });
      if (made.error) throw new Error("Could not create a test note.");
    }
    const page = await context.newPage();
    await page.goto("/");
    const note = (title: string) => page.getByRole("listitem").filter({ hasText: title }).first();
    const press = async (title: string, name: RegExp) => {
      await note(title).hover();
      await note(title).getByTestId("delete").click();
      await page.getByRole("button", { name }).click();
    };
    await expect(note("Keep me")).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(2500);

    // Cancelled: the note stays and nothing is sent.
    await note("Cancel me").hover();
    await note("Cancel me").getByTestId("delete").click();
    await expect(page.getByTestId("delete-confirm")).toBeVisible();
    await page.getByTestId("delete-no").click();
    await expect(note("Cancel me")).toBeVisible();
    await expect(page.getByTestId("delete-toast")).toHaveCount(0);

    // Undone: it leaves the board at once, comes back, and was never deleted.
    await press("Undo me", /yes, delete/i);
    await expect(note("Undo me")).toHaveCount(0);
    await expect(page.getByTestId("delete-toast")).toBeVisible();
    await page.getByTestId("delete-undo").click();
    await expect(note("Undo me")).toBeVisible();
    expect(await exists("Undo me")).toBe(true);

    // The toast ends: the note is deleted for good.
    await press("Time me", /yes, delete/i);
    await expect(note("Time me")).toHaveCount(0);
    expect(await exists("Time me")).toBe(true);
    await expect.poll(() => exists("Time me"), { timeout: 20_000 }).toBe(false);

    // Leaving the page: the delete is sent without waiting for the toast.
    await press("Close me", /yes, delete/i);
    await expect(note("Close me")).toHaveCount(0);
    await page.goto("about:blank");
    await expect.poll(() => exists("Close me"), { timeout: 20_000 }).toBe(false);
    expect(await exists("Keep me")).toBe(true);

    // No answer to the delete: the entry says so and offers Try again, which finishes it.
    const page2 = await context.newPage();
    let first = true;
    await page2.route("**/api/form-saves/todos/*/delete", async (route) => {
      if (first) { first = false; await route.abort(); } else await route.continue();
    });
    await page2.goto("/");
    await expect(page2.getByRole("listitem").filter({ hasText: "Retry me" }).first()).toBeVisible({ timeout: 30_000 });
    await page2.waitForTimeout(2500);
    const tile = page2.getByRole("listitem").filter({ hasText: "Retry me" }).first();
    await tile.hover();
    await tile.getByTestId("delete").click();
    await page2.getByRole("button", { name: /yes, delete/i }).click();
    const entry = page2.getByTestId("save-entry");
    await expect(entry).toBeVisible({ timeout: 20_000 });
    await expect(entry).toContainText("No answer came");
    expect(await exists("Retry me")).toBe(true);
    await page2.getByTestId("save-again").click();
    await expect.poll(() => exists("Retry me"), { timeout: 20_000 }).toBe(false);
    await expect(page2.getByTestId("save-entry")).toHaveCount(0);
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
});
