import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { localSessionCookies } from "./local-session";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

test("styling an open note shows each choice at once and keeps the last one", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(180_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `style-${randomUUID().slice(0, 8)}-lena@example.test`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: "Lena" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext();
  try {
    const cookies = await localSessionCookies(url, publicKey, userId, email);
    await context.addCookies(cookies.map(({ name, value }) => ({ name, value, url: baseURL })));
    const todo = await admin.from("todos").insert({ owner_id: userId, title: "Pack the tent", kind: "todo", color: "yellow" }).select("id").single();
    if (todo.error) throw new Error("Could not create a test note.");
    // A card with no placement is in Unsorted, so this is put on Focus.
    await admin.from("todo_focus").insert({ user_id: userId, todo_id: todo.data.id });
    const page = await context.newPage();
    // Saves are slow, so what is shown must not wait for them.
    await page.route("**/api/form-saves/todos/*/look", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    await page.goto(`/t/${todo.data.id}`);
    await expect(page.getByTestId("todo-screen")).toBeVisible({ timeout: 30_000 });
    // After the page has finished hydrating, which would otherwise close the panel again.
    await page.waitForTimeout(2500);
    await page.getByRole("button", { name: "Style", exact: true }).click();
    const panel = page.getByTestId("style");
    await expect(panel).toBeVisible();
    // After its opening motion, so the buttons are still when they are tapped.
    await page.waitForTimeout(600);
    for (const color of ["pink", "blue", "green"]) {
      await panel.getByRole("button", { name: color, exact: true }).click();
    }
    // At once: the note is already green and nothing is disabled while three saves are on their way.
    await expect(page.getByTestId("todo-screen")).toHaveAttribute("data-color", "green", { timeout: 1000 });
    await expect(panel.getByRole("button", { name: "pink", exact: true })).toBeEnabled();
    await expect(page.getByTestId("style-saving")).toBeVisible();
    await expect(page.getByTestId("save-chip")).toBeVisible({ timeout: 3000 });
    await expect(page.getByTestId("save-chip")).toHaveAttribute("data-state", "saving");
    await expect.poll(async () => (await admin.from("todos").select("color").eq("id", todo.data.id).single()).data?.color, { timeout: 30_000 }).toBe("green");
    await expect(page.getByTestId("style-saving")).toHaveCount(0, { timeout: 15_000 });
    await expect(page.getByTestId("save-chip")).toHaveCount(0, { timeout: 5000 });
    await expect(page.getByTestId("todo-screen")).toHaveAttribute("data-color", "green");
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
});

test("an everyday sticker frame is drawn and kept", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(180_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `paw-${randomUUID().slice(0, 8)}-lena@example.test`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: "Lena" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext();
  try {
    const cookies = await localSessionCookies(url, publicKey, userId, email);
    await context.addCookies(cookies.map(({ name, value }) => ({ name, value, url: baseURL })));
    const todo = await admin.from("todos").insert({ owner_id: userId, title: "Vet at 5", kind: "todo", color: "yellow" }).select("id").single();
    if (todo.error) throw new Error("Could not create a test note.");
    await admin.from("todo_focus").insert({ user_id: userId, todo_id: todo.data.id });
    const page = await context.newPage();
    await page.goto(`/t/${todo.data.id}`);
    await expect(page.getByTestId("todo-screen")).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(2500);
    await page.getByRole("button", { name: "Style", exact: true }).click();
    const panel = page.getByTestId("style");
    await expect(panel).toBeVisible();
    await page.waitForTimeout(600);
    await panel.getByRole("button", { name: "paw", exact: true }).click();
    await expect(page.getByTestId("todo-screen").getByTestId("frame")).toHaveAttribute("data-frame", "paw");
    await expect.poll(async () => (await admin.from("todo_frames").select("frame").eq("todo_id", todo.data.id).maybeSingle()).data?.frame, { timeout: 30_000 }).toBe("paw");
    await page.reload();
    await expect(page.getByTestId("todo-screen").getByTestId("frame")).toHaveAttribute("data-frame", "paw", { timeout: 30_000 });
    // The sticker is the app's own drawing, and it loads.
    const art = await page.request.get("/stickers/paw-top.svg");
    expect(art.ok()).toBe(true);
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
});

test("on a phone every frame and paper is in reach without scrolling sideways", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `phone-${randomUUID().slice(0, 8)}-sam@example.test`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: "Sam" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext({ viewport: { width: 375, height: 700 }, isMobile: true });
  try {
    const cookies = await localSessionCookies(url, publicKey, userId, email);
    await context.addCookies(cookies.map(({ name, value }) => ({ name, value, url: baseURL })));
    const todo = await admin.from("todos").insert({ owner_id: userId, title: "Pack", kind: "todo", color: "blue" }).select("id").single();
    if (todo.error) throw new Error("Could not create a test note.");
    const page = await context.newPage();
    await page.goto(`/t/${todo.data.id}`);
    await expect(page.getByTestId("todo-screen")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "Style", exact: true }).click();
    const panel = page.getByTestId("style");
    await expect(panel.getByRole("button", { name: "paw", exact: true })).toBeVisible();
    const fit = await panel.evaluate((root) => {
      const choices = [...root.querySelectorAll("button[aria-pressed]")].map((b) => b.getBoundingClientRect());
      const sideways = [...root.querySelectorAll("*")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== "visible").length;
      return { choices: choices.length, outside: choices.filter((b) => b.left < 0 || b.right > innerWidth).length, sideways };
    });
    expect(fit.choices).toBeGreaterThan(66);
    expect(fit).toMatchObject({ outside: 0, sideways: 0 });
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
});
