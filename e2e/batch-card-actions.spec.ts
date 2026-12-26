import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { localSessionCookies } from "./local-session";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

const ok = <T,>(result: { data: T; error: unknown }): NonNullable<T> => {
  if (result.error) throw new Error(`Setup failed: ${JSON.stringify(result.error)}`);
  return result.data as NonNullable<T>;
};

test("cards are selected on the board and moved, added, taken off and deleted together", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(240_000);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
    throw new Error("A local Supabase URL and keys are required.");
  }
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const run = randomUUID().slice(0, 8);
  const person = async (name: string) => {
    const email = `batch-${run}-${name.toLowerCase()}@example.test`;
    const made = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: name } });
    if (made.error || !made.data.user) throw new Error("Could not create a local test user.");
    return { id: made.data.user.id, email };
  };
  const sam = await person("Sam");
  const lena = await person("Lena");
  const context = await browser.newContext();
  try {
    const work = ok(await admin.from("boards").insert({ user_id: sam.id, name: `Work ${run}`, color: "blue", position: 1 }).select("id").single()).id;
    const home = ok(await admin.from("boards").insert({ user_id: sam.id, name: `Home ${run}`, color: "green", position: 2 }).select("id").single()).id;
    const team = ok(await admin.from("boards").insert({ user_id: lena.id, name: `Team ${run}`, color: "pink", position: 1, is_shared: true }).select("id").single()).id;
    ok(await admin.from("board_members").insert({ board_id: team, user_id: sam.id }));
    const card = async (owner: string, title: string) => ok(await admin.from("todos").insert({ owner_id: owner, title, kind: "todo", color: "yellow" }).select("id").single()).id;
    const onWork = await Promise.all(["Alpha", "Beta", "Gamma"].map((title) => card(sam.id, title)));
    ok(await admin.from("todo_boards").insert(onWork.map((todo_id) => ({ user_id: sam.id, todo_id, board_id: work }))));
    // Loose cards with no placement are in Unsorted.
    await Promise.all(["Loose one", "Loose two"].map((title) => card(sam.id, title)));
    const mine = await card(sam.id, "Sam on team");
    const theirs = await card(lena.id, "Lena on team");
    ok(await admin.from("board_cards").insert([{ board_id: team, todo_id: mine }, { board_id: team, todo_id: theirs }]));
    const placesOf = async (id: string) => (ok(await admin.from("todo_boards").select("board_id").eq("user_id", sam.id).eq("todo_id", id)) as { board_id: string }[]).map((r) => r.board_id).sort();
    const onTeam = async (id: string) => (ok(await admin.from("board_cards").select("todo_id").eq("board_id", team).eq("todo_id", id)) as unknown[]).length > 0;

    const cookies = await localSessionCookies(url, publicKey, sam.id, sam.email);
    await context.addCookies(cookies.map(({ name, value }) => ({ name, value, url: baseURL })));
    const page = await context.newPage();
    const note = (title: string) => page.getByRole("listitem").filter({ hasText: title }).first();
    // While a board first loads, the header can be on the page twice for a moment.
    const toggle = async () => { await expect(page.getByTestId("select-toggle")).toHaveCount(1); await page.getByTestId("select-toggle").click(); };
    const select = async (titles: string[]) => { for (const title of titles) await note(title).getByTestId("note-select").click(); };

    // Select by the toggle: a tap selects and does not open; Escape ends select mode.
    await page.goto(`/b/${work}`);
    await expect(note("Alpha")).toBeVisible({ timeout: 30_000 });
    await toggle();
    await expect(page.getByTestId("selection-bar")).toBeVisible();
    await expect(page.getByTestId("selection-move")).toBeDisabled();
    await select(["Alpha", "Beta"]);
    await expect(page).toHaveURL(new RegExp(`/b/${work}$`));
    await expect(note("Alpha").getByTestId("note-select")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("selection-count")).toContainText("2");
    // No drag handle in select mode, and the keyboard selects too.
    await expect(note("Alpha").getByTestId("move")).toHaveCount(0);
    await note("Gamma").getByTestId("note-select").focus();
    await page.keyboard.press("Space");
    await expect(note("Gamma").getByTestId("note-select")).toHaveAttribute("aria-pressed", "true");
    // Another button in the bar closes the boards list.
    await page.getByTestId("selection-move").click();
    await expect(page.getByTestId("selection-targets")).toBeVisible();
    await page.getByTestId("selection-all").click();
    await expect(page.getByTestId("selection-targets")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("selection-bar")).toHaveCount(0);
    // Clearing the selection also ends select mode.
    await toggle();
    await select(["Alpha"]);
    await page.getByTestId("selection-clear").click();
    await expect(page.getByTestId("selection-bar")).toHaveCount(0);
    await toggle();
    await expect(page.getByTestId("selection-count")).toContainText("0");
    // Turning select mode off and on again starts with the boards list closed.
    await select(["Alpha"]);
    await page.getByTestId("selection-move").click();
    await expect(page.getByTestId("selection-targets")).toBeVisible();
    await toggle();
    await toggle();
    await expect(page.getByTestId("selection-bar")).toBeVisible();
    await expect(page.getByTestId("selection-targets")).toHaveCount(0);
    await page.keyboard.press("Escape");

    // Move two cards to Home, then undo.
    await toggle();
    await select(["Alpha", "Beta"]);
    await page.getByTestId("selection-move").click();
    await page.getByTestId("selection-target").filter({ hasText: `Home ${run}` }).click();
    await expect(note("Alpha")).toHaveCount(0);
    await expect(page.getByTestId("selection-toast")).toContainText(/moved 2 cards/i);
    await expect.poll(() => placesOf(onWork[0])).toEqual([home]);
    await page.getByTestId("selection-undo").click();
    await expect.poll(() => placesOf(onWork[0])).toEqual([work]);
    await expect.poll(() => placesOf(onWork[1])).toEqual([work]);
    await expect(note("Alpha")).toBeVisible();

    // Shift-click starts select mode with that card; Take off puts its only board's card in Unsorted.
    await note("Gamma").getByTestId("note-link").click({ modifiers: ["Shift"] });
    await expect(page.getByTestId("selection-count")).toContainText("1");
    await page.getByTestId("selection-takeOff").click();
    // Take off asks first, and says where a card with no other board goes.
    await expect(page.getByTestId("selection-confirm-takeOff")).toContainText("Take 1 card off this board? A card on no other board goes to Unsorted.");
    await expect(note("Gamma")).toBeVisible();
    await page.getByTestId("selection-go").click();
    await expect(note("Gamma")).toHaveCount(0);
    await expect.poll(() => placesOf(onWork[2])).toEqual([]);

    // From Unsorted only Add is offered, and it takes the cards out of Unsorted.
    await page.goto("/b/unsorted");
    await expect(note("Loose one")).toBeVisible({ timeout: 30_000 });
    await toggle();
    await expect(page.getByTestId("selection-move")).toHaveCount(0);
    await expect(page.getByTestId("selection-takeOff")).toHaveCount(0);
    await page.getByTestId("selection-all").click();
    await page.getByTestId("selection-add").click();
    await page.getByTestId("selection-target").filter({ hasText: `Home ${run}` }).click();
    await expect(note("Loose one")).toHaveCount(0);
    await expect(note("Loose two")).toHaveCount(0);

    // On a shared board a member is warned that a card is not theirs, and only their own is taken off.
    await page.goto(`/b/${team}`);
    await expect(note("Lena on team")).toBeVisible({ timeout: 30_000 });
    await toggle();
    await select(["Sam on team", "Lena on team"]);
    await page.getByTestId("selection-takeOff").click();
    await expect(page.getByTestId("selection-warning")).toContainText(/isn't yours/i);
    await expect(page.getByTestId("selection-go")).toContainText("1");
    await page.getByTestId("selection-go").click();
    await expect.poll(() => onTeam(mine)).toBe(false);
    expect(await onTeam(theirs)).toBe(true);

    // Delete always asks, and Undo brings the cards back undeleted.
    await page.goto(`/b/${work}`);
    await expect(note("Alpha")).toBeVisible({ timeout: 30_000 });
    await toggle();
    await select(["Alpha", "Beta"]);
    await page.getByTestId("selection-delete").click();
    await expect(page.getByTestId("selection-confirm-split")).toContainText(/delete 2 cards/i);
    await page.getByTestId("selection-go").click();
    await expect(note("Alpha")).toHaveCount(0);
    await expect(page.getByTestId("delete-toast")).toContainText(/deleted 2 cards/i);
    await page.getByTestId("delete-undo").click();
    await expect(note("Alpha")).toBeVisible();
    await expect(note("Beta")).toBeVisible();
    await page.waitForTimeout(7000);
    expect((ok(await admin.from("todos").select("id").in("id", onWork.slice(0, 2))) as unknown[]).length).toBe(2);
  } finally {
    await context.close();
    await admin.auth.admin.deleteUser(sam.id);
    await admin.auth.admin.deleteUser(lena.id);
  }
});
