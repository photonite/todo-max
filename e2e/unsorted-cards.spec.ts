import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { localSessionCookies } from "./local-session";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

async function openSharing(page: Page, board: string) {
  await expect(async () => {
    await page.evaluate((id) => window.dispatchEvent(new CustomEvent("boards:edit", { detail: id })), board);
    await expect(page.getByTestId("board-tab-sharing")).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 30_000 });
  await page.getByTestId("board-tab-sharing").click();
}

test("cards with no board are in Unsorted, and leaving or deleting a shared board asks what to do with a person's own", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(240_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const ids: string[] = [];
  const contexts: BrowserContext[] = [];
  const run = randomUUID().slice(0, 8);

  async function person(name: string): Promise<{ id: string; page: Page }> {
    const email = `unsorted-${run}-${name.toLowerCase()}@example.test`;
    const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: name } });
    if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
    ids.push(created.data.user.id);
    const cookies = await localSessionCookies(url!, publicKey!, created.data.user.id, email);
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    contexts.push(context);
    await context.addCookies(cookies.map(({ name: n, value }) => ({ name: n, value, url: baseURL! })));
    return { id: created.data.user.id, page: await context.newPage() };
  }
  const ok = <T,>(result: { data: T; error: { message: string } | null }): NonNullable<T> => {
    if (result.error) throw new Error(result.error.message);
    return result.data as NonNullable<T>;
  };
  const made = async (owner: string, title: string, board?: string, focus = false) => {
    const id = ok(await admin.from("todos").insert({ owner_id: owner, title }).select("id").single()).id;
    if (board) ok(await admin.from("board_cards").insert({ board_id: board, todo_id: id }));
    if (focus) ok(await admin.from("todo_focus").insert({ user_id: owner, todo_id: id }));
    return id;
  };
  const tiles = (page: Page, title: string) => page.getByTestId("todo").filter({ hasText: title });

  try {
    const lena = await person("Lena");
    const sam = await person("Sam");
    const trip = ok(await admin.from("boards").insert({ user_id: lena.id, name: `Trip ${run}`, color: "blue", position: 1, is_shared: true }).select("id").single()).id;
    ok(await admin.from("board_members").insert({ board_id: trip, user_id: sam.id }));
    const home = ok(await admin.from("boards").insert({ user_id: sam.id, name: `Home ${run}`, color: "green", position: 1 }).select("id").single()).id;
    await made(sam.id, `Mine ${run}`, undefined, true);
    const tickets = await made(sam.id, `Tickets ${run}`, trip);
    const hotel = await made(sam.id, `Hotel ${run}`, trip);
    const maps = await made(sam.id, `Maps ${run}`, trip);
    await made(lena.id, `Itinerary ${run}`, trip);
    const direct = await made(lena.id, `Direct ${run}`);
    ok(await admin.from("todo_members").insert({ todo_id: direct, user_id: sam.id }));

    // A card made on a shared board is on that board only: not on Focus and not in Unsorted. A card shared directly arrives in Unsorted.
    await sam.page.goto("/");
    await expect(tiles(sam.page, `Mine ${run}`)).toHaveCount(1, { timeout: 30_000 });
    await expect(tiles(sam.page, `Tickets ${run}`)).toHaveCount(0);
    await sam.page.goto("/b/unsorted");
    await expect(tiles(sam.page, `Direct ${run}`)).toHaveCount(1, { timeout: 30_000 });
    for (const title of ["Tickets", "Hotel", "Maps", "Itinerary", "Mine"]) await expect(tiles(sam.page, `${title} ${run}`)).toHaveCount(0);
    await sam.page.goto("/");
    await sam.page.locator("main").getByTestId("board-title").click();
    const flag = sam.page.locator('[data-testid="board-flag"][data-board="unsorted"]');
    await expect(flag).toBeVisible();
    await expect(flag.locator("xpath=..").getByRole("button", { name: /edit/i })).toHaveCount(0);

    // Unsorted can be sorted, in its own way and without a custom order, and that leaves Focus's sort alone.
    await sam.page.goto("/b/unsorted");
    await sam.page.getByTestId("sort").click();
    const choices = sam.page.getByTestId("sort-menu").getByRole("group").first().getByRole("button");
    await expect(choices).toHaveCount(4);
    await choices.nth(3).click();
    await expect(async () => {
      const prefs = ok(await admin.from("board_preferences").select("sort, unsorted_sort").eq("user_id", sam.id));
      expect(prefs[0]?.unsorted_sort).toBe("title");
      expect(prefs[0]?.sort ?? "newest").toBe("newest");
    }).toPass({ timeout: 15_000 });

    // Putting a card on Focus takes it out of Unsorted.
    await sam.page.goto(`/t/${tickets}`);
    await sam.page.getByTestId("board-button").click();
    await sam.page.getByTestId("board-choice").first().click();
    await expect(async () => {
      expect(ok(await admin.from("todo_focus").select("todo_id").eq("user_id", sam.id).eq("todo_id", tickets)).length).toBe(1);
    }).toPass({ timeout: 15_000 });
    // The menu stays open, so the same card can go on another board too, and a press on a board it is on takes it off.
    await expect(sam.page.getByTestId("board-menu")).toBeVisible();
    await sam.page.getByTestId("board-choice").nth(1).click();
    await expect(async () => {
      expect(ok(await admin.from("todo_boards").select("todo_id").eq("user_id", sam.id).eq("board_id", home).eq("todo_id", tickets)).length).toBe(1);
    }).toPass({ timeout: 15_000 });
    await sam.page.getByTestId("board-choice").nth(1).click();
    await expect(async () => {
      expect(ok(await admin.from("todo_boards").select("todo_id").eq("user_id", sam.id).eq("board_id", home).eq("todo_id", tickets)).length).toBe(0);
    }).toPass({ timeout: 15_000 });
    await sam.page.goto("/");
    await expect(tiles(sam.page, `Tickets ${run}`)).toHaveCount(1, { timeout: 30_000 });
    await sam.page.goto("/b/unsorted");
    await expect(tiles(sam.page, `Tickets ${run}`)).toHaveCount(0);

    // Leaving: the dialog asks about the person's own cards, and taking them to a board takes them off the shared one.
    await sam.page.goto(`/b/${trip}`);
    await openSharing(sam.page, trip);
    await sam.page.getByTestId("leave-board").click();
    await expect(sam.page.getByTestId("card-choice")).toContainText("3 cards");
    await expect(sam.page.getByTestId("card-choice-keep")).toBeChecked();
    await sam.page.getByTestId("card-choice-board").check({ force: true });
    await sam.page.getByTestId("card-choice-pick").selectOption(home);
    await sam.page.getByRole("button", { name: "Confirm" }).click();
    // He lands on the board his cards went to, with no editor left open.
    await expect(sam.page).toHaveURL(new RegExp(`/b/${home}$`), { timeout: 20_000 });
    await expect(sam.page.getByTestId("board-edit-info")).toHaveCount(0);
    await expect(async () => {
      const placed = ok(await admin.from("todo_boards").select("todo_id").eq("user_id", sam.id).eq("board_id", home));
      expect(placed.map((p) => p.todo_id).sort()).toEqual([hotel, maps, tickets].sort());
      expect(ok(await admin.from("board_cards").select("todo_id").eq("board_id", trip)).length).toBe(1);
      expect(ok(await admin.from("board_members").select("user_id").eq("board_id", trip).eq("user_id", sam.id).is("ended_at", null)).length).toBe(0);
    }).toPass({ timeout: 20_000 });

    // Deleting a shared board: the owner's cards are left with no board by default, and deleting them asks twice.
    await lena.page.goto(`/b/${trip}`);
    await expect(tiles(lena.page, `Itinerary ${run}`)).toHaveCount(1, { timeout: 30_000 });
    await expect(async () => {
      await lena.page.evaluate((id) => window.dispatchEvent(new CustomEvent("boards:edit", { detail: id })), trip);
      await expect(lena.page.getByTestId("board-edit-info")).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 30_000 });
    await lena.page.getByTestId("board-edit-info").click();
    await lena.page.getByTestId("delete-board").click();
    await expect(lena.page.getByTestId("card-choice")).toContainText("1 card");
    await expect(lena.page.getByTestId("card-choice-unsorted")).toBeChecked();
    await lena.page.getByTestId("card-choice-delete").check({ force: true });
    await expect(lena.page.getByTestId("card-choice-warning")).toBeVisible();
    await lena.page.getByTestId("confirm-delete-board").click();
    await expect(lena.page.getByTestId("confirm-delete-board")).toContainText("Delete the cards");
    expect(ok(await admin.from("boards").select("id").eq("id", trip)).length).toBe(1);
    await lena.page.getByTestId("confirm-delete-board").click();
    await expect(lena.page).toHaveURL(/\/$/, { timeout: 20_000 });
    await expect(async () => {
      expect(ok(await admin.from("boards").select("id").eq("id", trip)).length).toBe(0);
      expect(ok(await admin.from("todos").select("id").eq("owner_id", lena.id)).map((t) => t.id)).toEqual([direct]);
    }).toPass({ timeout: 20_000 });
    // Sam's cards were taken to his board, so the owner's deleting left them alone.
    expect(ok(await admin.from("todos").select("id").eq("owner_id", sam.id)).length).toBe(4);
  } finally {
    for (const context of contexts) await context.close();
    for (const id of ids) await admin.auth.admin.deleteUser(id);
  }
});
