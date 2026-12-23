import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { localSessionCookies } from "./local-session";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test("putting the last card of Unsorted on a board leaves it open over Unsorted, and Unsorted goes once it is closed", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(180_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) throw new Error("A local Supabase URL and keys are required.");
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const run = randomUUID().slice(0, 8);
  const email = `last-${run}@example.test`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: "Sam" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const sam = created.data.user.id;
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    await context.addCookies((await localSessionCookies(url, publicKey, sam, email)).map(({ name, value }) => ({ name, value, url: baseURL })));
    const page = await context.newPage();
    const ok = <T,>(result: { data: T; error: { message: string } | null }): NonNullable<T> => {
      if (result.error) throw new Error(result.error.message);
      return result.data as NonNullable<T>;
    };
    const made = async (title: string, focus = false) => {
      const id = ok(await admin.from("todos").insert({ owner_id: sam, title }).select("id").single()).id;
      if (focus) ok(await admin.from("todo_focus").insert({ user_id: sam, todo_id: id }));
      return id;
    };
    const lastOne = await made(`Last ${run}`);
    const other = await made(`Other ${run}`, true);
    const path = () => new URL(page.url()).pathname;

    // The only card in Unsorted goes on Focus: its screen stays up, over Unsorted, and nothing switches.
    await page.goto("/b/unsorted");
    await page.getByTestId("todo").filter({ hasText: `Last ${run}` }).locator('a[href^="/t/"]').first().click();
    await expect(page.getByTestId("detail")).toBeVisible();
    await page.getByTestId("board-button").click();
    await page.getByTestId("board-choice").first().click();
    await expect(async () => {
      expect(ok(await admin.from("todo_focus").select("todo_id").eq("user_id", sam).eq("todo_id", lastOne)).length).toBe(1);
    }).toPass({ timeout: 15_000 });
    // Longer than the page takes to refresh and to act on what it finds.
    await page.waitForTimeout(3000);
    await expect(page.getByTestId("detail")).toBeVisible();
    expect(path()).toBe(`/t/${lastOne}`);
    await expect(page.getByTestId("board-menu")).toBeVisible();

    // Closed, Unsorted is empty, so it is no longer a place to be.
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });

    // And an empty Unsorted still takes a person to the default board when they go to it.
    await page.goto("/b/unsorted");
    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });

    // Another card opens as itself.
    await page.getByTestId("todo").filter({ hasText: `Other ${run}` }).locator('a[href^="/t/"]').first().click();
    await expect(page).toHaveURL(new RegExp(`/t/${other}`));
    await expect(page.getByTestId("detail")).toContainText(`Other ${run}`);
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(sam);
  }
});
