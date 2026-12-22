import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { localSessionCookies } from "./local-session";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

test("reordering notes is sent in the background, so a note can be opened at once", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `order-${randomUUID().slice(0, 8)}-marta@example.test`;
  const password = "correct horse battery";
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Marta" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const cookies = await localSessionCookies(url, publicKey, userId, email);
    await context.addCookies(cookies.map(({ name, value }) => ({ name, value, url: baseURL })));
    for (const title of ["First", "Second", "Third"]) {
      const made = await admin.from("todos").insert({ owner_id: userId, title, kind: "todo", color: "yellow" }).select("id").single();
      if (made.error) throw new Error("Could not create a test note.");
      // A card with no placement is in Unsorted, so these are put on Focus.
      await admin.from("todo_focus").insert({ user_id: userId, todo_id: made.data.id });
    }
    const page = await context.newPage();
    // The server is slow to take the new order.
    // A server action would make the page wait for it; a tracked save does not.
    await page.route("**/*", async (route) => {
      const request = route.request();
      if (request.method() === "POST" && (request.headers()["next-action"] || request.url().includes("/form-saves/boards/arrange"))) {
        await new Promise((resolve) => setTimeout(resolve, 8000));
      }
      await route.continue();
    });
    await page.goto("/");
    const tiles = page.getByTestId("todo");
    await expect(tiles).toHaveCount(3, { timeout: 30_000 });
    await page.waitForTimeout(2500);
    const from = (await tiles.nth(0).boundingBox())!;
    const to = (await tiles.nth(2).boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2 + 10, to.y + to.height / 2 + 10, { steps: 15 });
    await page.mouse.up();
    const started = Date.now();
    await tiles.filter({ hasText: "Second" }).getByTestId("note-link").click();
    await expect(page).toHaveURL(/\/t\//, { timeout: 6000 });
    expect(Date.now() - started).toBeLessThan(6000);
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
});

test("ticking and pinning a note are sent in the background, so another note can be opened at once", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `tick-${randomUUID().slice(0, 8)}-sam@example.test`;
  const password = "correct horse battery";
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Sam" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const cookies = await localSessionCookies(url, publicKey, userId, email);
    await context.addCookies(cookies.map(({ name, value }) => ({ name, value, url: baseURL })));
    for (const title of ["First", "Second", "Third"]) {
      const made = await admin.from("todos").insert({ owner_id: userId, title, kind: "todo", color: "yellow" }).select("id").single();
      if (made.error) throw new Error("Could not create a test note.");
      // A card with no placement is in Unsorted, so these are put on Focus.
      await admin.from("todo_focus").insert({ user_id: userId, todo_id: made.data.id });
    }
    const page = await context.newPage();
    // The server is slow to take either save.
    await page.route("**/*", async (route) => {
      const request = route.request();
      if (request.method() === "POST" && (request.headers()["next-action"] || /\/form-saves\/todos\/[^/]+\/(status|pin)$/.test(request.url()))) {
        await new Promise((resolve) => setTimeout(resolve, 8000));
      }
      await route.continue();
    });
    await page.goto("/");
    const tiles = page.getByTestId("todo");
    await expect(tiles).toHaveCount(3, { timeout: 30_000 });
    await page.waitForTimeout(2500);
    await tiles.filter({ hasText: "First" }).getByTestId("complete").click();
    const started = Date.now();
    await tiles.filter({ hasText: "Second" }).getByTestId("note-link").click();
    await expect(page).toHaveURL(/\/t\//, { timeout: 6000 });
    expect(Date.now() - started).toBeLessThan(6000);
    // The pin on the open note does not hold the note either.
    await page.getByRole("button", { name: "Pin", exact: true }).click();
    await expect(page.getByTestId("todo-screen").getByRole("heading", { level: 2 })).toBeVisible();
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
});

test("a new note and an edit are sent in the background while the board stays usable", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(180_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `quick-${randomUUID().slice(0, 8)}-ana@example.test`;
  const password = "correct horse battery";
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: "Ana" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext();
  const count = async (title: string) => {
    const { data } = await admin.from("todos").select("id").eq("owner_id", userId).eq("title", title);
    return data?.length ?? 0;
  };
  try {
    const cookies = await localSessionCookies(url, publicKey, userId, email);
    await context.addCookies(cookies.map(({ name, value }) => ({ name, value, url: baseURL })));
    const made = await admin.from("todos").insert({ owner_id: userId, title: "Old plan", kind: "todo", color: "yellow", description: "first" }).select("id").single();
    if (made.error) throw new Error("Could not create a test note.");
    await admin.from("todo_focus").insert({ user_id: userId, todo_id: made.data.id });
    const page = await context.newPage();
    // Every save is slow, so what is shown must not wait for it.
    let failNext = false;
    await page.route("**/api/form-saves/todos", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      await new Promise((resolve) => setTimeout(resolve, 3000));
      if (failNext) { failNext = false; return route.fulfill({ status: 400, contentType: "application/json", body: "{}" }); }
      return route.continue();
    });
    await page.route("**/api/form-saves/todos/*/edit", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      await route.continue();
    });
    await page.goto("/");
    await expect(page.getByRole("listitem").filter({ hasText: "Old plan" }).first()).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(2500);

    // A new note: the form closes at once and a tile stands in for it, while the board can still be used.
    await page.getByTestId("pad").click();
    await page.getByRole("textbox", { name: "Title" }).fill("Book the venue");
    await page.getByRole("button", { name: "Stick it" }).click();
    await expect(page).toHaveURL(/\/t\//);
    await page.keyboard.press("Escape");
    await expect(page).not.toHaveURL(/\/t\//);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByTestId("note-saving")).toContainText("Book the venue");
    await expect(page.getByTestId("note-saving").locator(".saving-tile")).toHaveCSS("opacity", "1");
    await expect(page.getByTestId("note-saving").getByTestId("sync-cue")).toBeVisible();
    expect(await count("Book the venue")).toBe(0);
    await page.getByTestId("pad").click();
    await expect(page.getByRole("textbox", { name: "Title" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("note-saving")).toHaveCount(0, { timeout: 20_000 });
    await expect(page.getByRole("listitem").filter({ hasText: "Book the venue" }).first()).toBeVisible();
    expect(await count("Book the venue")).toBe(1);

    // A save that is turned down: the tile goes, and the failure offers Recover draft.
    failNext = true;
    await page.getByTestId("pad").click();
    await page.getByRole("textbox", { name: "Title" }).fill("Doomed note");
    await page.getByRole("button", { name: "Stick it" }).click();
    await expect(page).toHaveURL(/\/t\//);
    await page.keyboard.press("Escape");
    await expect(page).not.toHaveURL(/\/t\//);
    await expect(page.getByTestId("note-saving")).toBeVisible();
    await expect(page.getByTestId("note-saving")).toHaveCount(0, { timeout: 20_000 });
    await expect(page.getByTestId("save-entry")).toBeVisible();
    await page.getByTestId("save-recover").click();
    await expect(page.getByRole("textbox", { name: "Title" })).toHaveValue("Doomed note");
    expect(await count("Doomed note")).toBe(0);

    // An edit: the editor closes and the note shows the new text while it saves, and closing back to the board shows the dirty card immediately at full opacity.
    await page.keyboard.press("Escape");
    // Cards opened before stay in the page, hidden.
    const screen = page.locator('[data-testid="todo-screen"]:visible');
    await page.getByTestId("todo").filter({ hasText: "Old plan" }).getByTestId("note-link").click();
    await expect(screen).toBeVisible({ timeout: 30_000 });
    await screen.getByRole("heading", { level: 2 }).click();
    await page.getByRole("textbox", { name: "Title" }).fill("New plan");
    await page.getByRole("textbox", { name: "Title" }).press("Enter");
    await screen.getByTestId("description").click();
    await page.getByRole("textbox", { name: "Description" }).fill("second");
    await page.getByRole("textbox", { name: "Description" }).blur();
    await expect(screen.getByTestId("description")).toHaveText("second");
    const { data: before } = await admin.from("todos").select("description").eq("id", made.data.id).single();
    expect(before?.description).toBe("first");
    await page.keyboard.press("Escape");
    const updatedCard = page.getByTestId("todo").filter({ hasText: "New plan" }).getByTestId("note");
    await expect(updatedCard).toBeVisible();
    await expect(updatedCard).toHaveAttribute("data-dirty", "true");
    await expect(updatedCard.getByTestId("sync-cue")).toBeVisible();
    await expect(updatedCard).toHaveCSS("opacity", "1");
    await expect(page.locator(".bricks")).toHaveCSS("opacity", "1");
    // Reopening a dirty card before its save lands still shows the pending values.
    await page.getByTestId("todo").filter({ hasText: "New plan" }).getByTestId("note-link").click();
    await expect(screen).toContainText("New plan");
    await expect(screen.getByTestId("description")).toHaveText("second");
    await page.keyboard.press("Escape");
    await expect.poll(async () => (await admin.from("todos").select("title, description").eq("id", made.data.id).single()).data, { timeout: 20_000 }).toEqual({ title: "New plan", description: "second" });
    // The old and new card can both show for a moment while the refresh swaps them.
    await expect(updatedCard).toHaveCount(1, { timeout: 20_000 });
    await expect(updatedCard).not.toHaveAttribute("data-dirty", "true", { timeout: 20_000 });
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
});
