import { randomUUID } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

test("a slow refresh after a change shows the loading note and dims the activity", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(180_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `load-${randomUUID().slice(0, 8)}-lena@example.test`;
  const password = "correct horse battery";
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Lena" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext();
  try {
    let jar: { name: string; value: string }[] = [];
    const client = createServerClient(url, publicKey, { cookies: { getAll: () => [], setAll: (next) => { jar = next; } } });
    const signedIn = await client.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw new Error("Could not sign in the test user.");
    await context.addCookies(jar.map(({ name, value }) => ({ name, value, url: baseURL })));
    const todo = await admin.from("todos").insert({ owner_id: userId, title: "Pack the tent", kind: "todo", color: "yellow" }).select("id").single();
    if (todo.error) throw new Error("Could not create a test note.");
    const page = await context.newPage();
    await page.goto(`/t/${todo.data.id}`);
    await expect(page.getByTestId("todo-screen")).toBeVisible({ timeout: 30_000 });
    // After hydration, which would otherwise close the style panel again.
    await page.waitForTimeout(2500);
    await page.route("**/t/**", async (route) => {
      if (route.request().headers()["rsc"] === "1") await new Promise((resolve) => setTimeout(resolve, 2500));
      await route.continue();
    });
    await page.getByRole("button", { name: "Style", exact: true }).click();
    await page.waitForTimeout(600);
    await page.getByTestId("style").getByRole("button", { name: "pink", exact: true }).click();
    // The refresh after the save is slow: the note shows it, and the activity dims in place.
    await expect(page.getByTestId("load-chip")).toBeVisible({ timeout: 6000 });
    await expect(page.locator("html")).toHaveAttribute("data-fetching", "");
    await expect(page.getByTestId("activity")).toBeVisible();
    await expect(page.getByTestId("load-chip")).toHaveCount(0, { timeout: 15_000 });
    await expect(page.locator("html")).not.toHaveAttribute("data-fetching", "");
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
});

test("switching boards shows the loading note while the board is slow", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(180_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `load-${randomUUID().slice(0, 8)}-lena@example.test`;
  const password = "correct horse battery";
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Lena" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext();
  try {
    let jar: { name: string; value: string }[] = [];
    const client = createServerClient(url, publicKey, { cookies: { getAll: () => [], setAll: (next) => { jar = next; } } });
    const signedIn = await client.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw new Error("Could not sign in the test user.");
    await context.addCookies(jar.map(({ name, value }) => ({ name, value, url: baseURL })));
    const todo = await admin.from("todos").insert({ owner_id: userId, title: "Pack the tent", kind: "todo", color: "yellow" }).select("id").single();
    if (todo.error) throw new Error("Could not create a test note.");
    const page = await context.newPage();
    const other = await admin.from("boards").insert({ user_id: userId, name: "Camping", color: "blue", position: 5 }).select("id").single();
    if (other.error) throw new Error("Could not create a second board.");
    await page.goto("/");
    await expect(page.getByTestId("board-flag").first()).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(2500);
    await page.route("**/b/**", async (route) => {
      if (route.request().headers()["rsc"] === "1") await new Promise((resolve) => setTimeout(resolve, 2500));
      await route.continue();
    });
    // The number keys open the boards in order.
    await page.keyboard.press("2");
    await expect(page.getByTestId("load-chip")).toBeVisible({ timeout: 6000 });
    await expect(page.getByTestId("load-chip")).toHaveCount(0, { timeout: 15_000 });
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
});

test("pinning a note shows the saving note while the save is slow, and the note stays usable", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(180_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `load-${randomUUID().slice(0, 8)}-lena@example.test`;
  const password = "correct horse battery";
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Lena" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext();
  try {
    let jar: { name: string; value: string }[] = [];
    const client = createServerClient(url, publicKey, { cookies: { getAll: () => [], setAll: (next) => { jar = next; } } });
    const signedIn = await client.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw new Error("Could not sign in the test user.");
    await context.addCookies(jar.map(({ name, value }) => ({ name, value, url: baseURL })));
    const todo = await admin.from("todos").insert({ owner_id: userId, title: "Pack the tent", kind: "todo", color: "yellow" }).select("id").single();
    if (todo.error) throw new Error("Could not create a test note.");
    const page = await context.newPage();
    await page.goto(`/t/${todo.data.id}`);
    await expect(page.getByTestId("todo-screen")).toBeVisible({ timeout: 30_000 });
    // After hydration, which would otherwise close the style panel again.
    await page.waitForTimeout(2500);
    // Pinning is a tracked save, not a server action, so nothing waits for it.
    await page.route("**/api/form-saves/todos/*/pin", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2500));
      await route.continue();
    });
    await page.getByRole("button", { name: "Pin", exact: true }).click();
    await expect(page.getByTestId("save-chip")).toBeVisible({ timeout: 6000 });
    await expect(page.getByRole("button", { name: "Edit", exact: true })).toBeEnabled();
    await expect(page.getByTestId("save-chip")).toHaveCount(0, { timeout: 15_000 });
    await expect(page.getByRole("button", { name: "Unpin", exact: true })).toBeVisible({ timeout: 15_000 });
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
});

test("an opened note shows its card with the right colour before the page arrives", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(180_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `load-${randomUUID().slice(0, 8)}-lena@example.test`;
  const password = "correct horse battery";
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Lena" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext();
  try {
    let jar: { name: string; value: string }[] = [];
    const client = createServerClient(url, publicKey, { cookies: { getAll: () => [], setAll: (next) => { jar = next; } } });
    const signedIn = await client.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw new Error("Could not sign in the test user.");
    await context.addCookies(jar.map(({ name, value }) => ({ name, value, url: baseURL })));
    const todo = await admin.from("todos").insert({ owner_id: userId, title: "Pack the tent", kind: "todo", color: "yellow" }).select("id").single();
    if (todo.error) throw new Error("Could not create a test note.");
    const page = await context.newPage();
    await admin.from("todos").update({ color: "pink" }).eq("id", todo.data.id);
    await page.goto("/");
    await expect(page.getByTestId("note-link").first()).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(2500);
    await page.route("**/t/**", async (route) => {
      if (route.request().headers()["rsc"] === "1") await new Promise((resolve) => setTimeout(resolve, 3000));
      await route.continue();
    });
    await page.getByTestId("note-link").first().click();
    // At once, in the note's own colour, with the title it already knows; the rest is a placeholder.
    await expect(page.getByTestId("todo-card")).toHaveAttribute("data-color", "pink", { timeout: 1000 });
    await expect(page.getByTestId("todo-skeleton-title")).toHaveText("Pack the tent");
    await expect(page.getByTestId("todo-screen")).toHaveAttribute("data-color", "pink", { timeout: 30_000 });
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
});
