import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { localSessionCookies } from "./local-session";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

const ok = <T,>(result: { data: T; error: { message: string } | null }): NonNullable<T> => {
  if (result.error) throw new Error(result.error.message);
  return result.data as NonNullable<T>;
};

/** A user with, on Focus: "Pack the bags" (subtasks Tent, Boots and a deep one), a done "Return the tent", and "Buy gas"; and a second board. */
async function withBoard(browser: Browser, baseURL: string | undefined, width: number, run: (page: Page, other: string, add: (title: string) => Promise<unknown>) => Promise<void>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const email = `search-${randomUUID().slice(0, 8)}@example.test`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: "Nora" } });
  if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
  const userId = created.data.user.id;
  const context = await browser.newContext({ viewport: { width, height: 800 } });
  try {
    const note = async (title: string, extra: Record<string, unknown> = {}) => {
      const id = ok(await admin.from("todos").insert({ owner_id: userId, title, kind: "todo", color: "yellow", ...extra }).select("id").single()).id as string;
      if (!extra.parent_id) ok(await admin.from("todo_focus").insert({ user_id: userId, todo_id: id }).select("todo_id"));
      return id;
    };
    const bags = await note("Pack the bags");
    await note("Tent", { parent_id: bags });
    const boots = await note("Boots", { parent_id: bags });
    await note("Laces", { parent_id: boots, description: "the long red ones" });
    await note("Return the tent", { status: "done" });
    await note("Buy gas");
    const other = ok(await admin.from("boards").insert({ user_id: userId, name: "Garden", color: "green", position: 1 }).select("id").single()).id as string;

    const cookies = await localSessionCookies(url, publicKey, userId, email);
    await context.addCookies(cookies.map(({ name, value }) => ({ name, value, url: baseURL })));
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByTestId("todo").filter({ hasText: "Buy gas" }).first()).toBeVisible({ timeout: 30_000 });
    // While the board streams in, its loading copy is still on the page beside the real one.
    await expect(page.locator('div[hidden][id^="S:"]')).toHaveCount(0);
    await expect(page.getByTestId("todo").filter({ hasText: "Buy gas" })).toHaveCount(1);
    await run(page, other, (title) => note(title));
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(userId);
  }
}

const card = (page: Page, title: string) => page.getByTestId("todo").filter({ has: page.getByTestId("note-title").filter({ hasText: title }) });

test("searching narrows the board as you type, and the search belongs to its board", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  await withBoard(browser, baseURL, 1280, async (page, other, add) => {
    const header = page.locator("[data-board-bar]");
    await expect(header.getByTestId("pin-mode")).toHaveCount(0);
    // Search comes before sort.
    const search = header.getByTestId("search-open");
    const sort = header.getByTestId("sort");
    expect((await search.boundingBox())!.x).toBeLessThan((await sort.boundingBox())!.x);

    await search.click();
    const field = page.getByTestId("search-field");
    await expect(field).toBeFocused();
    await expect(sort).toBeHidden();
    await expect(header.getByTestId("pad")).toBeHidden();
    await expect(header.getByTestId("search-filters")).toBeVisible();

    // A done card shows while searching, and a note shows through its subtask, marked.
    await field.fill("tent");
    await expect(card(page, "Pack the bags")).toBeVisible();
    await expect(card(page, "Return the tent")).toBeVisible();
    await expect(card(page, "Buy gas")).toBeHidden();
    await expect(card(page, "Pack the bags").locator("[data-sub-id]").filter({ hasText: "Tent" })).toHaveCSS("font-weight", "600");
    // The words are marked where they are: "tent" in the done card's title and in the subtask.
    const marked = () => page.evaluate(() => [...(CSS.highlights.get("board-search") ?? [])].map((r) => r.toString()));
    await expect.poll(marked).toEqual(expect.arrayContaining(["tent", "Tent"]));
    await page.screenshot({ path: "/private/tmp/claude-501/s/915873106026/scratchpad/shots/highlight.png" });

    // A deep subtask, by its description, gets a line of its own.
    await field.fill("red");
    await expect(card(page, "Pack the bags").getByTestId("search-line")).toHaveText(/Laces/);
    await expect.poll(marked).not.toContain("tent");
    await expect(card(page, "Buy gas")).toBeHidden();

    // Nothing here: every board is offered. Enter stays on the board.
    await field.fill("passport");
    await field.press("Enter");
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("no-match-all")).toBeVisible();

    // Back from a note, it is still searched.
    await field.fill("gas");
    await card(page, "Buy gas").getByTestId("note-link").click();
    await expect(page).toHaveURL(/\/t\//);
    await page.goBack();
    await expect(page.getByTestId("search-field")).toHaveValue("gas");
    await expect(card(page, "Pack the bags")).toBeHidden();

    // Escape clears and closes; the done card is hidden again.
    await page.getByTestId("search-field").press("Escape");
    await expect(page.getByTestId("search-field")).toBeHidden();
    await expect(sort).toBeVisible();
    await expect(card(page, "Return the tent")).toBeHidden();
    await expect(card(page, "Pack the bags")).toBeVisible();

    // Cmd or Ctrl and K opens it; an empty field closes when left.
    await page.keyboard.press("ControlOrMeta+k");
    await expect(page.getByTestId("search-field")).toBeFocused();
    await page.locator("main").click({ position: { x: 5, y: 400 } });
    await expect(page.getByTestId("search-field")).toBeHidden();

    // Words typed stay when focus leaves, and are not the next board's.
    await page.getByTestId("search-open").click();
    await page.getByTestId("search-field").fill("gas");
    await page.locator("main").click({ position: { x: 5, y: 400 } });
    await expect(page.getByTestId("search-field")).toHaveValue("gas");
    // Every board is the same header switched on: the words and the filters stay, the address changes in place, and back is off.
    const todo = () => page.getByTestId("filter-status-menu").getByRole("button", { name: "To do", exact: true, includeHidden: true });
    const toggle = page.getByTestId("search-all");
    await page.getByTestId("filter-status").click();
    await todo().click();
    await page.keyboard.press("Escape");
    // Marked, to tell whether the header stays the same element or is drawn again.
    await page.getByTestId("search-field").evaluate((el) => el.setAttribute("data-kept", ""));
    await toggle.click();
    await expect(toggle).toHaveAttribute("data-scope", "all");
    await expect(page).toHaveURL(/\/search\?q=gas&scope=all&from=default$/);
    await expect(toggle).toHaveAttribute("data-scope", "all");
    await expect(page.getByTestId("search-result").filter({ hasText: "Buy gas" })).toHaveCount(1);
    await expect(card(page, "Pack the bags")).toBeHidden();
    await page.screenshot({ path: "/private/tmp/claude-501/s/915873106026/scratchpad/shots/all-on.png" });
    await expect(page.locator("[data-testid=search-field][data-kept]")).toHaveValue("gas");
    await expect(todo()).toHaveAttribute("aria-pressed", "true");
    // A card changed elsewhere refreshes the board from the server; the header stays and every board is still searched.
    await add("Gas can");
    await page.waitForTimeout(2500);
    await expect(page).toHaveURL(/\/search\?q=gas&scope=all&from=default$/);
    await expect(page.locator("[data-testid=search-field][data-kept]")).toHaveValue("gas");
    await expect(toggle).toHaveAttribute("data-scope", "all");
    await expect(page.getByTestId("search-page")).toBeVisible();
    await toggle.click();
    await expect(page).toHaveURL(/\/$/);
    await expect(toggle).toHaveAttribute("data-scope", "board");
    await expect(page.locator("[data-testid=search-field][data-kept]")).toHaveValue("gas");
    await expect(card(page, "Buy gas")).toBeVisible();
    await page.screenshot({ path: "/private/tmp/claude-501/s/915873106026/scratchpad/shots/all-off.png" });
    await expect(todo()).toHaveAttribute("aria-pressed", "true");
    await toggle.click();
    await expect(page).toHaveURL(/scope=all/);
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
    await expect(toggle).toHaveAttribute("data-scope", "board");
    await expect(page.locator("[data-testid=search-field][data-kept]")).toHaveValue("gas");
    // A reload, or the address shared, searches every board for the words in it; the old search page's address leads here too.
    await toggle.click();
    await page.getByTestId("search-field").fill("gas tent");
    await expect(page).toHaveURL(/\/search\?q=gas\+tent&scope=all/);
    await page.reload();
    await expect(page.getByTestId("search-field")).toHaveValue("gas tent");
    await expect(page.getByTestId("search-page")).toBeVisible();
    await page.evaluate(() => sessionStorage.clear());
    await page.goto("/search?q=boots&scope=all&from=default");
    await expect(page).toHaveURL(/\/search\?q=boots/);
    await expect(page.getByTestId("search-field")).toHaveValue("boots");
    await expect(page.getByTestId("search-result").filter({ hasText: "Pack the bags" })).toHaveCount(1);
    // Every board's search that names its board has a way back to it, keeping the words.
    await page.getByTestId("search-back").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("search-field")).toHaveValue("boots");
    await expect(page.getByTestId("search-back")).toBeHidden();
    await page.getByTestId("filter-status").click();
    await todo().click();
    await page.keyboard.press("Escape");
    await page.goto(`/b/${other}`);
    await expect(page.getByTestId("search-open")).toBeVisible();
    await expect(page.getByTestId("search-field")).toBeHidden();
    await page.goto("/");
    await expect(page.getByTestId("search-open")).toBeVisible();
    await expect(page.getByTestId("search-field")).toBeHidden();
  });
});

test("on a phone the search takes the whole bar", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  await withBoard(browser, baseURL, 375, async (page) => {
    const header = page.locator("[data-board-bar]");
    await expect(header.getByTestId("search-open")).toBeVisible();
    await expect(header.getByTestId("sort")).toBeVisible();
    await header.getByTestId("search-open").click();
    await expect(header.getByTestId("search-close")).toBeVisible();
    await expect(header.getByTestId("filters-phone")).toBeVisible();
    await expect(header.locator('[popovertarget="notifications-menu"]')).toBeHidden();
    await expect(header.getByTestId("pad")).toBeHidden();
    await page.getByTestId("search-field").fill("tent");
    await expect(card(page, "Buy gas")).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await header.getByTestId("search-close").click();
    await expect(page.getByTestId("search-field")).toBeHidden();
    await expect(card(page, "Buy gas")).toBeVisible();
  });
});
