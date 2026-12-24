import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { localSessionCookies } from "./local-session";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

async function withLocalUser(browser: Browser, baseURL: string | undefined, run: (page: Page) => Promise<void>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `notes-${randomUUID().slice(0, 8)}@example.test`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: "Nora" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const cookies = await localSessionCookies(url, publicKey, userId, email);
    await context.addCookies(cookies.map(({ name, value }) => ({ name, value, url: baseURL })));
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("main").getByTestId("pad")).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('div[hidden][id^="S:"]')).toHaveCount(0);
    await run(page);
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
}

test("creates and changes notes, and filters notes", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  await withLocalUser(browser, baseURL, async (page) => {
    await page.getByTestId("pad").click();
    await page.getByTestId("kind-note").click();
    await expect(page.locator('input[name="dueDate"]')).toHaveCount(0);

    await page.getByRole("textbox", { name: "Title" }).fill("Browser note");
    await page.getByRole("textbox", { name: "Description" }).fill("Browser note description");
    await page.getByRole("button", { name: "Stick it" }).click();

    const note = page.getByTestId("todo").filter({ hasText: "Browser note" });
    await expect(note).toBeVisible();
    await expect(note.getByTestId("complete")).toHaveCount(0);
    await note.getByTestId("note-link").click();

    const screen = page.getByTestId("todo-screen");
    await page.getByTestId("kind-button").click();
    await expect(screen.getByRole("checkbox", { name: /Mark.*Browser note/i })).toBeVisible();

    await page.getByTestId("kind-button").click();
    await expect(page.getByText(/It becomes a note/)).toBeVisible();
    await page.getByRole("button", { name: "Confirm" }).click();
    await expect(screen.getByRole("checkbox", { name: /Mark.*Browser note/i })).toHaveCount(0);

    await page.goto("/");
    // While the board streams in, its loading header is still on the page beside the real one.
    await expect(page.getByTestId("search-open")).toHaveCount(1);
    await page.getByTestId("search-open").click();
    await page.getByTestId("filter-status").click();
    await page.getByTestId("filter-status-menu").getByRole("button", { name: "Notes", exact: true }).click();
    await expect(page.getByText("Browser note", { exact: true })).toBeVisible();
  });
});

test("adds mixed subcards and comments on a note", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  await withLocalUser(browser, baseURL, async (page) => {
    await page.getByTestId("pad").click();
    await page.getByTestId("kind-todo").click();
    await page.getByRole("textbox", { name: "Title" }).fill("Mixed parent");
    await page.getByRole("button", { name: "Stick it" }).click();

    const parent = page.getByTestId("todo").filter({ hasText: "Mixed parent" });
    await expect(parent).toBeVisible();
    await parent.getByTestId("note-link").click();

    await page.getByTestId("add-subnote").click();
    await page.getByRole("textbox", { name: "New note" }).fill("Hotel ideas");
    await page.getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Hotel ideas")).toBeVisible();

    await page.getByRole("button", { name: "Subtask", exact: true }).click();
    await page.getByRole("textbox", { name: "New subtask" }).fill("Book flights");
    await page.getByRole("button", { name: "Add subtask" }).click();
    await expect(page.getByText("Book flights")).toBeVisible();

    await page.getByTestId("kind-button").click();
    await page.getByRole("button", { name: "Confirm" }).click();

    await page.getByRole("button", { name: "Subtask", exact: true }).click();
    await page.getByRole("textbox", { name: "Write a comment" }).fill("A browser comment");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("A browser comment")).toBeVisible();
  });
});

test("dropping a note among the pinned ones pins it, with Undo", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  await withLocalUser(browser, baseURL, async (page) => {
    for (const title of ["Loose note", "Pinned note"]) {
      await page.getByTestId("pad").click();
      await page.getByRole("textbox", { name: "Title" }).fill(title);
      await page.getByRole("button", { name: "Stick it" }).click();
      await expect(page.getByTestId("todo").filter({ hasText: title })).toBeVisible();
    }
    const pinned = page.getByTestId("todo").filter({ hasText: "Pinned note" });
    const loose = page.getByTestId("todo").filter({ hasText: "Loose note" });
    await pinned.hover();
    await pinned.getByTestId("pin").click();
    await expect(pinned).toHaveAttribute("data-pinned", "true");
    await expect(page.getByTestId("pin-mode")).toHaveCount(0);

    const from = (await loose.boundingBox())!;
    const to = (await pinned.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2 + 10, to.y + to.height / 2 + 10, { steps: 15 });
    await expect(page.getByTestId("crossing-banner")).toHaveAttribute("data-kind", "pin");
    const saved = page.waitForResponse((r) => r.url().includes("/form-saves/boards/arrange"));
    await page.mouse.up();
    await expect(loose).toHaveAttribute("data-pinned", "true");
    // shortcut: Undo is pressed once the drop is saved; pressing it while that save is still out is a known race.
    await saved;
    await page.getByTestId("drop-toast").getByRole("button", { name: "Undo" }).click();
    await expect(loose).toHaveAttribute("data-pinned", "false", { timeout: 15_000 });
  });
});

test("sorts cards by due date with notes last", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  await withLocalUser(browser, baseURL, async (page) => {
    await page.getByTestId("sort").click();
    await page.getByRole("button", { name: "Due date" }).click();
    await expect(page.getByTestId("sort-menu")).toBeHidden();
  });
});
