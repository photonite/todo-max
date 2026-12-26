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
async function withBoard(browser: Browser, baseURL: string | undefined, width: number, run: (page: Page, other: string, add: (title: string) => Promise<unknown>, notify: () => Promise<unknown>) => Promise<void>, touch = false) {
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
  const context = await browser.newContext({ viewport: { width, height: 800 }, hasTouch: touch });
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
    const notify = async () => ok(await admin.from("notifications").insert({ user_id: userId, kind: "accepted", actor_name: "Rafa", todo_title: "Buy gas" }).select("id"));
    await run(page, other, (title) => note(title), notify);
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
    await expect(page.locator("[data-testid=search-field][data-kept]")).toHaveValue("gas");
    await expect(todo()).toHaveAttribute("aria-pressed", "true");
    // A card changed elsewhere refreshes the board from the server; the header stays and every board is still searched.
    await add("Gas can");
    // Time for the live refresh to arrive; nothing on the page marks it, and the point is what survives it.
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
    // Every board's search that names its board has a way back to it, which clears and closes the search.
    await page.getByTestId("search-back").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("search-field")).toBeHidden();
    await expect(page.getByTestId("search-back")).toBeHidden();
    await expect(card(page, "Buy gas")).toBeVisible();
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
    await expect(header.getByTestId("more")).toBeVisible();
    await header.getByTestId("search-open").click();
    await expect(header.getByTestId("more")).toBeHidden();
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

test("on a phone the header makes room for the name, and the more menu holds select, sort and notifications", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  await withBoard(browser, baseURL, 375, async (page, _other, _add, notify) => {
    const header = page.locator("[data-board-bar]");
    const more = header.getByTestId("more");
    const menu = page.getByTestId("more-menu");
    for (const id of ["board-title", "search-open", "more"]) await expect(header.getByTestId(id)).toBeVisible();
    for (const id of ["select-toggle", "sort"]) await expect(header.getByTestId(id)).toBeHidden();
    await expect(header.locator('[popovertarget="notifications-menu"]')).toBeHidden();
    await expect(header.getByRole("button", { name: "Account" })).toBeVisible();
    await expect(header.getByTestId("more-unread")).toHaveCount(0);

    // A personal board has no people row; Escape closes the menu and gives the focus back.
    await more.click();
    await expect(menu).toBeVisible();
    await expect(menu.getByTestId("more-people")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(more).toBeFocused();

    // The board's settings are a row too.
    await more.click();
    await menu.getByTestId("more-settings").click();
    await expect(menu).toBeHidden();
    await expect(page.getByTestId("manage-board")).toBeVisible();
    await page.getByTestId("manage-board").getByRole("button", { name: "Done" }).click();
    await expect(page.getByTestId("manage-board")).toHaveCount(0);
    await expect(header.getByTestId("board-title-edit")).toBeHidden();

    await more.click();
    await menu.getByTestId("more-select").click();
    await expect(menu).toBeHidden();
    await expect(page.getByTestId("selection-bar")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("selection-bar")).toBeHidden();

    // Sort opens the sort sheet in place of the menu.
    await more.click();
    await expect(menu.getByTestId("more-sort")).toContainText("Newest first");
    await menu.getByTestId("more-sort").click();
    await expect(menu).toBeHidden();
    await page.getByTestId("sort-menu").getByRole("button", { name: "Title" }).click();
    await expect(page.getByTestId("sort-menu")).toBeHidden();
    await expect(async () => {
      await more.click();
      await expect(menu.getByTestId("more-sort")).toContainText("Title", { timeout: 1_000 });
    }).toPass();
    await page.keyboard.press("Escape");

    // An unread notification marks the button; opening the list from the menu reads it.
    await notify();
    await page.reload();
    await expect(more).toHaveAccessibleName("More, 1 unread notification");
    await expect(header.getByTestId("more-unread")).toBeVisible();
    await more.click();
    await expect(menu.getByTestId("more-notifications")).toContainText("1");
    await menu.getByTestId("more-notifications").click();
    await expect(menu).toBeHidden();
    await expect(page.locator("#notifications-menu")).toBeVisible();
    await expect(page.getByTestId("notification")).toContainText("Rafa");
    await page.keyboard.press("Escape");
    await expect(header.getByTestId("more-unread")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test("on a wide screen every tool keeps its own button and there is no more menu", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  await withBoard(browser, baseURL, 1280, async (page) => {
    const header = page.locator("[data-board-bar]");
    for (const id of ["search-open", "select-toggle", "sort"]) await expect(header.getByTestId(id)).toBeVisible();
    await expect(header.locator('[popovertarget="notifications-menu"]')).toBeVisible();
    await expect(header.getByTestId("more")).toBeHidden();

    // Pointing at the name only lights it; pressing it brings out the boards, and pressing again puts them away.
    const title = header.getByTestId("board-title");
    const flags = page.getByTestId("board-flags");
    await title.hover();
    await page.waitForTimeout(400);
    await expect(flags).toHaveAttribute("data-shown", "false");
    await expect(title).toHaveAttribute("aria-expanded", "false");
    await title.click();
    await expect(flags).toHaveAttribute("data-shown", "true");
    await expect(title).toHaveAttribute("aria-expanded", "true");
    await page.waitForTimeout(2200);
    await expect(flags).toHaveAttribute("data-shown", "true");
    await title.click();
    await expect(flags).toHaveAttribute("data-shown", "false");
    await title.focus();
    await page.keyboard.press("Enter");
    await expect(flags).toHaveAttribute("data-shown", "true");
    await page.keyboard.press("Escape");
    await expect(flags).toHaveAttribute("data-shown", "false");
    // The settings button beside the name opens the board's panel.
    await header.getByTestId("board-title-edit").click();
    await expect(page.getByTestId("manage-board")).toBeVisible();
    await page.getByTestId("manage-board").getByRole("button", { name: "Done" }).click();
    await expect(page.getByTestId("manage-board")).toHaveCount(0);

    // From the keyboard, unselecting the only selected card ends select mode and leaves the focus on that card.
    await header.getByTestId("select-toggle").click();
    const choose = card(page, "Buy gas").getByTestId("note-select");
    await choose.focus();
    await page.keyboard.press("Space");
    await expect(choose).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Space");
    await expect(page.getByTestId("selection-bar")).toBeHidden();
    await expect(card(page, "Buy gas").getByTestId("note-link")).toBeFocused();

    // Selected cards the search hides stay selected, and the bar and the question say how many are out of view.
    await header.getByTestId("select-toggle").click();
    await card(page, "Buy gas").getByTestId("note-select").click();
    await card(page, "Pack the bags").getByTestId("note-select").click();
    await header.getByTestId("search-open").click();
    await page.getByTestId("search-field").fill("tent");
    await expect(card(page, "Buy gas")).toBeHidden();
    const bar = page.getByTestId("selection-bar");
    await expect(bar.getByTestId("selection-count")).toHaveText("2 selected");
    await expect(bar.getByTestId("selection-hidden")).toHaveText("1");
    await expect(bar.getByTestId("selection-hidden")).toHaveAttribute("aria-label", "1 selected card is hidden by the search or filters");
    await bar.getByTestId("selection-delete").click();
    await expect(bar.getByTestId("selection-confirm-hidden")).toHaveText("Includes 1 card the search or filters hide");
    await bar.getByTestId("selection-cancel").click();
    await page.getByTestId("search-field").fill("");
    await expect(card(page, "Buy gas")).toBeVisible();
    await expect(bar.getByTestId("selection-hidden")).toHaveCount(0);
    await expect(bar.getByTestId("selection-count")).toHaveText("2 selected");
  });
});

for (const width of [375, 1280]) {
  test(`at ${width}px a press outside the boards only puts them away`, async ({ browser, baseURL }, testInfo) => {
    testInfo.setTimeout(120_000);
    const phone = width < 640;
    await withBoard(browser, baseURL, width, async (page) => {
      const flags = page.getByTestId("board-flags");
      const title = page.locator("[data-board-bar]").getByTestId("board-title");
      const at = page.url();
      const box = (await card(page, "Buy gas").getByTestId("note-link").boundingBox())!;
      if (phone) await title.tap();
      else await title.click();
      await expect(flags).toHaveAttribute("data-shown", "true");
      // Pressed where a note is: on a phone it is under the dimmed page, on a wide screen beside the boards.
      if (phone) await page.touchscreen.tap(box.x + 10, box.y + box.height / 2);
      else await page.mouse.click(box.x + 10, box.y + box.height / 2);
      await expect(flags).toHaveAttribute("data-shown", "false");
      await page.waitForTimeout(500);
      expect(page.url()).toBe(at);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }, phone);
  });
}

/** A finger on the screen at a point, held for `ms`, moved by `by`, then lifted. */
async function hold(page: Page, x: number, y: number, ms: number, by = { x: 0, y: 0 }) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
  await page.waitForTimeout(ms);
  for (let i = 1; i <= 10 && (by.x || by.y); i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + (by.x * i) / 10, y: y + (by.y * i) / 10 }] });
    await page.waitForTimeout(30);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}

test("on a phone a finger held still on a note selects it, a tap opens it, and a hold that moves drags it", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(120_000);
  await withBoard(browser, baseURL, 375, async (page) => {
    const at = page.url();
    const centre = async (title: string) => {
      const name = card(page, title).getByTestId("note-title");
      await expect(name).toBeVisible();
      const b = (await name.boundingBox())!;
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };

    // A short tap still opens the note.
    let p = await centre("Buy gas");
    await page.touchscreen.tap(p.x, p.y);
    await expect(page).not.toHaveURL(at);
    await expect(page.getByTestId("selection-bar")).toBeHidden();
    await page.goBack();
    await expect(page).toHaveURL(at);
    await expect(page.getByRole("complementary")).toHaveCount(0);

    // Held still: select mode, with that note selected, and it does not open.
    p = await centre("Buy gas");
    await hold(page, p.x, p.y, 600);
    await expect(page.getByTestId("selection-bar")).toBeVisible();
    await expect(card(page, "Buy gas").getByTestId("note-select")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("selection-count")).toContainText("1");
    await page.waitForTimeout(400);
    expect(page.url()).toBe(at);
    // Unselecting the only selected card ends select mode.
    await card(page, "Buy gas").getByTestId("note-select").tap();
    await expect(page.getByTestId("selection-bar")).toBeHidden();
    expect(page.url()).toBe(at);

    // Held on the done checkbox: selected, and still not done.
    const box = card(page, "Buy gas").getByRole("checkbox");
    const b = (await box.boundingBox())!;
    await hold(page, b.x + b.width / 2, b.y + b.height / 2, 600);
    await expect(page.getByTestId("selection-bar")).toBeVisible();
    await expect(card(page, "Buy gas").getByTestId("note-select")).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("Escape");
    await expect(box).not.toBeChecked();

    // Held and moved: a drag, not select mode.
    p = await centre("Buy gas");
    const to = await centre("Pack the bags");
    await hold(page, p.x, p.y, 500, { x: to.x - p.x, y: to.y - p.y + 10 });
    await expect(page.getByTestId("selection-bar")).toBeHidden();
    await expect(page.getByTestId("note-title").first()).toHaveText("Pack the bags");

  }, true);
});
