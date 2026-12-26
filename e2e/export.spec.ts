import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { localSessionCookies } from "./local-session";

// Runs against a local Supabase with throwaway users, never a hosted one. The app must be pointed at the same project.
test.skip(process.env.RUN_LOCAL_BOARD_E2E !== "1", "Requires explicitly enabled local Supabase test users.");

test.use({ actionTimeout: 20_000 });

test("a card and a board are exported from their controls, in both formats, and exporting changes nothing", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(240_000);
  const { admin, person, ok, run, cleanup } = await setup(browser, baseURL);
  try {
    const sam = await person("Sam");
    const made = async (title: string, extra: Record<string, unknown> = {}) => ok(await admin.from("todos").insert({ owner_id: sam.id, title, ...extra }).select("id").single()).id;
    const trip = await made(`Trip ${run}`, { due_date: "2026-12-24" });
    const flights = await made(`Flights ${run}`, { parent_id: trip });
    await made(`Window seat ${run}`, { parent_id: flights, kind: "note" });
    ok(await admin.from("todo_entries").insert({ todo_id: trip, author_id: sam.id, author_name: "Sam", body: `Bring the passports ${run}` }));
    ok(await admin.from("todo_focus").insert({ user_id: sam.id, todo_id: trip }));
    // Only Sam's rows: other suites run alongside and change the rest of the database.
    const counts = async () => {
      const ids = (ok(await admin.from("todos").select("id").eq("owner_id", sam.id)) as { id: string }[]).map((r) => r.id);
      const rows = async (table: string, column: string, values: string[]) => (await admin.from(table).select("*", { count: "exact", head: true }).in(column, values)).count;
      return [await rows("todo_activity", "todo_id", ids), await rows("notifications", "user_id", [sam.id]), ids.length, await rows("todo_entries", "todo_id", ids)].join(",");
    };
    const before = await counts();

    // The card: from its own screen, as JSON with everything, and read back from the file the browser saved.
    await sam.page.goto(`/t/${trip}`);
    const detail = sam.page.getByTestId("detail");
    await detail.getByTestId("export-card-button").click();
    const panel = sam.page.locator(`#export-${trip}`);
    await expect(panel).toBeVisible();
    await testInfo.attach("export-panel", { body: await sam.page.screenshot(), contentType: "image/png" });
    const save = async () => {
      const [download] = await Promise.all([sam.page.waitForEvent("download"), panel.getByTestId("export-go").click()]);
      return { name: download.suggestedFilename(), text: await readFile((await download.path())!, "utf8") };
    };
    const json = await save();
    expect(json.name).toBe(`Trip ${run}-${new Date().toISOString().slice(0, 10)}.json`);
    const file = JSON.parse(json.text);
    expect(file).toMatchObject({ version: 1, scope: "card", cards: [{ title: `Trip ${run}`, dueDate: "2026-12-24", cards: [{ title: `Flights ${run}`, cards: [{ title: `Window seat ${run}`, kind: "note" }] }] }] });
    expect(json.text).toContain(`Bring the passports ${run}`);

    // The choices are the person's: with comments and sub-cards off, neither is in the file, and as Markdown there is no arrangement to choose.
    await detail.getByTestId("export-card-button").click();
    await panel.getByTestId("export-detail-comments").setChecked(false);
    await panel.getByTestId("export-detail-subcards").setChecked(false);
    const bare = JSON.parse((await save()).text);
    expect(bare.cards[0].cards).toEqual([]);
    expect(JSON.stringify(bare)).not.toContain("comments");

    await detail.getByTestId("export-card-button").click();
    await panel.getByTestId("export-format-markdown").click();
    await expect(panel.getByTestId("export-detail-arrangement")).toHaveCount(0);
    await panel.getByTestId("export-detail-comments").setChecked(true);
    await panel.getByTestId("export-detail-subcards").setChecked(true);
    const markdown = await save();
    expect(markdown.name).toMatch(/\.md$/);
    expect(markdown.text).toContain(`- [ ] Trip ${run}`);
    expect(markdown.text).toContain(`  - [ ] Flights ${run}`);
    expect(markdown.text).toMatch(new RegExp(`^ {4}- Window seat ${run}$`, "m"));
    expect(markdown.text).toContain(`Bring the passports ${run}`);

    // The board, from its management panel and nowhere else: the default board holds what is on Focus.
    await sam.page.goto("/");
    await expect(sam.page.getByTestId("export-board-button")).toHaveCount(0);
    await expect(async () => {
      await sam.page.evaluate(() => window.dispatchEvent(new CustomEvent("boards:edit", { detail: null })));
      await expect(sam.page.getByTestId("manage-board")).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 30_000 });
    await sam.page.getByTestId("manage-board").getByTestId("board-more").click();
    await sam.page.getByTestId("board-more-menu").getByTestId("export-board-button").click();
    const board = sam.page.locator("#export-board-default");
    await expect(board).toBeVisible();
    // The last choice comes back: it was Markdown.
    await expect(board.getByTestId("export-format-markdown")).toHaveAttribute("aria-checked", "true");
    await board.getByTestId("export-format-json").click();
    const [download] = await Promise.all([sam.page.waitForEvent("download"), board.getByTestId("export-go").click()]);
    const boardFile = JSON.parse(await readFile((await download.path())!, "utf8"));
    expect(boardFile).toMatchObject({ scope: "board", board: { id: null }, cards: [{ title: `Trip ${run}` }] });

    // Unsorted has no export.
    await sam.page.goto("/b/unsorted");
    expect((await sam.page.request.get("/api/export/board/unsorted")).status()).toBe(404);

    // Four exports later, nothing in the app has changed: no activity, no notification, no card, no comment.
    expect(await counts()).toBe(before);
  } finally {
    await cleanup();
  }
});

test("an export holds what the person can see and no more", async ({ browser, baseURL }, testInfo) => {
  testInfo.setTimeout(240_000);
  const { admin, person, ok, run, cleanup } = await setup(browser, baseURL);
  try {
    const sam = await person("Sam");
    const lena = await person("Lena");
    const made = async (owner: string, title: string, extra: Record<string, unknown> = {}) => ok(await admin.from("todos").insert({ owner_id: owner, title, ...extra }).select("id").single()).id;
    // Lena is invited to one sub-card and not to the card above it.
    const trip = await made(sam.id, `Trip ${run}`);
    const flights = await made(sam.id, `Flights ${run}`, { parent_id: trip });
    ok(await admin.from("todo_members").insert({ todo_id: flights, user_id: lena.id }));
    // And she is on a shared board that holds one of Sam's cards but not his others.
    const shared = ok(await admin.from("boards").insert({ user_id: sam.id, name: `Shared ${run}`, color: "blue", position: 1, is_shared: true }).select("id").single()).id;
    ok(await admin.from("board_members").insert({ board_id: shared, user_id: lena.id }));
    const onBoard = await made(sam.id, `On board ${run}`);
    ok(await admin.from("board_cards").insert({ board_id: shared, todo_id: onBoard }));
    await made(sam.id, `Private ${run}`);

    const subCard = await lena.page.request.get(`/api/export/card/${flights}?format=json`);
    expect(subCard.status()).toBe(200);
    const text = await subCard.text();
    expect(text).toContain(`Flights ${run}`);
    // No card above it, and no address of anyone.
    expect(text).not.toContain(`Trip ${run}`);
    expect(text).not.toContain("@");
    expect((await lena.page.request.get(`/api/export/card/${trip}`)).status()).toBe(404);

    const sharedFile = await lena.page.request.get(`/api/export/board/${shared}`);
    expect(sharedFile.status()).toBe(200);
    const titles = (JSON.parse(await sharedFile.text()).cards as { title: string }[]).map((c) => c.title);
    expect(titles).toEqual([`On board ${run}`]);
    // Leaving out the cards of other people leaves out Sam's.
    const own = JSON.parse(await (await lena.page.request.get(`/api/export/board/${shared}?shared=0`)).text());
    expect(own.cards).toEqual([]);

    // Somebody who is signed out gets nothing.
    const stranger = await browser.newContext();
    const refused = await stranger.request.get(`${baseURL}/api/export/card/${flights}`);
    expect(refused.status()).toBe(401);
    await stranger.close();
  } finally {
    await cleanup();
  }
});

async function setup(browser: import("@playwright/test").Browser, baseURL: string | undefined) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !publicKey || !secret || !["127.0.0.1", "localhost"].includes(new URL(url).hostname)) throw new Error("A local Supabase URL and keys are required.");
  if (!baseURL) throw new Error("Playwright's baseURL is required.");
  const admin = createClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const ids: string[] = [];
  const contexts: BrowserContext[] = [];
  const run = randomUUID().slice(0, 8);
  async function person(name: string): Promise<{ id: string; page: Page }> {
    const email = `export-${run}-${name.toLowerCase()}@example.test`;
    const created = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: name } });
    if (created.error || !created.data.user) throw new Error("Could not create a local test user.");
    ids.push(created.data.user.id);
    const cookies = await localSessionCookies(url!, publicKey!, created.data.user.id, email);
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
    contexts.push(context);
    await context.addCookies(cookies.map(({ name: n, value }) => ({ name: n, value, url: baseURL! })));
    return { id: created.data.user.id, page: await context.newPage() };
  }
  const ok = <T,>(result: { data: T; error: { message: string } | null }): NonNullable<T> => {
    if (result.error) throw new Error(result.error.message);
    return result.data as NonNullable<T>;
  };
  const cleanup = async () => {
    for (const context of contexts) await context.close();
    for (const id of ids) await admin.auth.admin.deleteUser(id);
  };
  return { admin, person, ok, run, cleanup };
}
